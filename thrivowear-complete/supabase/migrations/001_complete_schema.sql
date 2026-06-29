-- =============================================================================
-- THRIVO WEAR — Complete Production Database Schema
-- Version: 1.0.0
-- Apply: Supabase SQL Editor or `supabase db push`
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";   -- Fast trigram text search
CREATE EXTENSION IF NOT EXISTS "btree_gin"; -- GIN index for composite searches

-- =============================================================================
-- ENUMS
-- =============================================================================
CREATE TYPE user_role AS ENUM ('owner', 'manager', 'sales_staff', 'warehouse_staff');
CREATE TYPE movement_type AS ENUM ('received', 'distributed', 'returned', 'damaged', 'adjustment', 'sale');
CREATE TYPE payment_method AS ENUM ('cash', 'eft', 'capitec_send', 'fnb_ewallet', 'card', 'other');
CREATE TYPE payment_status AS ENUM ('pending', 'partial', 'completed', 'overdue', 'written_off');
CREATE TYPE alert_type AS ENUM ('low_stock', 'overdue_payment', 'new_sale', 'new_return', 'employee_action', 'system');
CREATE TYPE alert_severity AS ENUM ('info', 'warning', 'critical');
CREATE TYPE activity_action AS ENUM (
  'login', 'logout',
  'create_product', 'update_product', 'delete_product',
  'create_seller', 'update_seller', 'delete_seller',
  'distribute_stock', 'return_stock', 'damage_stock', 'receive_stock',
  'record_payment', 'update_payment',
  'create_customer', 'update_customer',
  'create_employee', 'update_employee', 'deactivate_employee',
  'export_report', 'view_report',
  'update_settings', 'change_password'
);

-- =============================================================================
-- PROFILES (extends auth.users)
-- =============================================================================
CREATE TABLE profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL,
  role          user_role NOT NULL DEFAULT 'sales_staff',
  phone         TEXT,
  avatar_url    TEXT,
  avatar_color  TEXT DEFAULT '#2563eb',
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  invited_by    UUID REFERENCES profiles(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- PRODUCTS (Inventory items with barcode support)
-- =============================================================================
CREATE TABLE products (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name                TEXT NOT NULL,
  sku                 TEXT UNIQUE,
  barcode             TEXT UNIQUE,
  category            TEXT,
  description         TEXT,
  image_url           TEXT,
  image_public_id     TEXT,            -- Cloudinary public ID for deletion
  unit_cost           DECIMAL(10,2) NOT NULL DEFAULT 0,
  unit_price          DECIMAL(10,2) NOT NULL DEFAULT 0,
  total_stock         INTEGER NOT NULL DEFAULT 0,
  low_stock_threshold INTEGER NOT NULL DEFAULT 20,
  is_active           BOOLEAN NOT NULL DEFAULT TRUE,
  created_by          UUID REFERENCES profiles(id),
  updated_by          UUID REFERENCES profiles(id),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Full-text search vector
  search_vector       TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(name,'') || ' ' || coalesce(sku,'') || ' ' || coalesce(barcode,'') || ' ' || coalesce(category,'') || ' ' || coalesce(description,''))
  ) STORED
);

CREATE INDEX idx_products_search   ON products USING GIN(search_vector);
CREATE INDEX idx_products_barcode  ON products(barcode) WHERE barcode IS NOT NULL;
CREATE INDEX idx_products_sku      ON products(sku) WHERE sku IS NOT NULL;
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_active   ON products(is_active);

-- =============================================================================
-- CUSTOMERS
-- =============================================================================
CREATE TABLE customers (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name           TEXT NOT NULL,
  email          TEXT,
  phone          TEXT,
  address        TEXT,
  city           TEXT,
  notes          TEXT,
  total_spent    DECIMAL(12,2) NOT NULL DEFAULT 0,
  is_active      BOOLEAN NOT NULL DEFAULT TRUE,
  created_by     UUID REFERENCES profiles(id),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  search_vector  TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(name,'') || ' ' || coalesce(email,'') || ' ' || coalesce(phone,'') || ' ' || coalesce(city,''))
  ) STORED
);

CREATE INDEX idx_customers_search ON customers USING GIN(search_vector);
CREATE INDEX idx_customers_phone  ON customers(phone) WHERE phone IS NOT NULL;

-- =============================================================================
-- SELLERS (Distribution agents)
-- =============================================================================
CREATE TABLE sellers (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          TEXT NOT NULL,
  phone         TEXT,
  email         TEXT,
  location      TEXT,
  avatar_color  TEXT DEFAULT '#2563eb',
  credit_limit  DECIMAL(10,2) DEFAULT 0,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  notes         TEXT,
  created_by    UUID REFERENCES profiles(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- STOCK MOVEMENTS (Immutable ledger — never delete, only add)
-- =============================================================================
CREATE TABLE stock_movements (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id     UUID NOT NULL REFERENCES products(id),
  seller_id      UUID REFERENCES sellers(id),
  customer_id    UUID REFERENCES customers(id),
  movement_type  movement_type NOT NULL,
  quantity       INTEGER NOT NULL CHECK (quantity != 0),
  unit_price     DECIMAL(10,2),
  unit_cost      DECIMAL(10,2),
  total_value    DECIMAL(12,2),
  reference_no   TEXT,
  batch_id       UUID,          -- Groups items in the same transaction
  notes          TEXT,
  created_by     UUID NOT NULL REFERENCES profiles(id),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_movements_product  ON stock_movements(product_id);
CREATE INDEX idx_movements_seller   ON stock_movements(seller_id);
CREATE INDEX idx_movements_customer ON stock_movements(customer_id);
CREATE INDEX idx_movements_type     ON stock_movements(movement_type);
CREATE INDEX idx_movements_date     ON stock_movements(created_at DESC);
CREATE INDEX idx_movements_batch    ON stock_movements(batch_id) WHERE batch_id IS NOT NULL;

-- =============================================================================
-- PAYMENTS
-- =============================================================================
CREATE TABLE payments (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  seller_id       UUID REFERENCES sellers(id),
  customer_id     UUID REFERENCES customers(id),
  amount          DECIMAL(10,2) NOT NULL CHECK (amount > 0),
  payment_method  payment_method NOT NULL DEFAULT 'cash',
  status          payment_status NOT NULL DEFAULT 'completed',
  reference_no    TEXT,
  notes           TEXT,
  payment_date    DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date        DATE,
  created_by      UUID NOT NULL REFERENCES profiles(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_seller   ON payments(seller_id);
CREATE INDEX idx_payments_customer ON payments(customer_id);
CREATE INDEX idx_payments_date     ON payments(payment_date DESC);
CREATE INDEX idx_payments_status   ON payments(status);

-- =============================================================================
-- ACTIVITY LOGS (Immutable audit trail)
-- =============================================================================
CREATE TABLE activity_logs (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID NOT NULL REFERENCES profiles(id),
  action       activity_action NOT NULL,
  entity_type  TEXT,           -- 'product', 'seller', 'payment', etc.
  entity_id    UUID,
  entity_name  TEXT,           -- Human-readable name at time of action
  details      JSONB,          -- Full context snapshot
  ip_address   INET,
  user_agent   TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_logs_user   ON activity_logs(user_id);
CREATE INDEX idx_logs_action ON activity_logs(action);
CREATE INDEX idx_logs_entity ON activity_logs(entity_type, entity_id);
CREATE INDEX idx_logs_date   ON activity_logs(created_at DESC);

-- =============================================================================
-- ALERTS
-- =============================================================================
CREATE TABLE alerts (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type         alert_type NOT NULL,
  severity     alert_severity NOT NULL DEFAULT 'info',
  title        TEXT NOT NULL,
  message      TEXT NOT NULL,
  entity_type  TEXT,
  entity_id    UUID,
  is_read      BOOLEAN NOT NULL DEFAULT FALSE,
  is_resolved  BOOLEAN NOT NULL DEFAULT FALSE,
  read_by      UUID REFERENCES profiles(id),
  resolved_by  UUID REFERENCES profiles(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at  TIMESTAMPTZ
);

CREATE INDEX idx_alerts_unread    ON alerts(is_read) WHERE is_read = FALSE;
CREATE INDEX idx_alerts_type      ON alerts(type);
CREATE INDEX idx_alerts_date      ON alerts(created_at DESC);

-- =============================================================================
-- SYSTEM SETTINGS
-- =============================================================================
CREATE TABLE system_settings (
  key        TEXT PRIMARY KEY,
  value      JSONB NOT NULL,
  updated_by UUID REFERENCES profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO system_settings (key, value) VALUES
  ('business_name',       '"Thrivo Wear"'),
  ('business_email',      '"info@thrivoclothing.co.za"'),
  ('business_phone',      '"+27 11 000 0000"'),
  ('currency',            '"ZAR"'),
  ('currency_symbol',     '"R"'),
  ('low_stock_threshold', '20'),
  ('backup_enabled',      'true'),
  ('email_alerts',        'true');

-- =============================================================================
-- COMPUTED VIEWS
-- =============================================================================

-- Inventory with computed available stock
CREATE VIEW inventory_view AS
SELECT
  p.*,
  COALESCE(SUM(CASE
    WHEN sm.movement_type IN ('received') THEN sm.quantity
    WHEN sm.movement_type IN ('distributed', 'damaged', 'sale') THEN -sm.quantity
    WHEN sm.movement_type = 'returned' THEN sm.quantity
    WHEN sm.movement_type = 'adjustment' THEN sm.quantity
    ELSE 0
  END), 0) + p.total_stock AS available_stock,
  COALESCE(SUM(CASE WHEN sm.movement_type = 'distributed' THEN sm.quantity ELSE 0 END), 0) AS total_distributed,
  COALESCE(SUM(CASE WHEN sm.movement_type = 'returned' THEN sm.quantity ELSE 0 END), 0) AS total_returned,
  COALESCE(SUM(CASE WHEN sm.movement_type = 'damaged' THEN sm.quantity ELSE 0 END), 0) AS total_damaged,
  COALESCE(SUM(CASE WHEN sm.movement_type = 'sale' THEN sm.quantity ELSE 0 END), 0) AS total_sold,
  (p.total_stock + COALESCE(SUM(CASE
    WHEN sm.movement_type = 'received' THEN sm.quantity
    WHEN sm.movement_type IN ('distributed', 'damaged', 'sale') THEN -sm.quantity
    WHEN sm.movement_type = 'returned' THEN sm.quantity
    WHEN sm.movement_type = 'adjustment' THEN sm.quantity
    ELSE 0
  END), 0)) * p.unit_price AS stock_value,
  CASE WHEN (p.total_stock + COALESCE(SUM(CASE
    WHEN sm.movement_type = 'received' THEN sm.quantity
    WHEN sm.movement_type IN ('distributed', 'damaged', 'sale') THEN -sm.quantity
    WHEN sm.movement_type = 'returned' THEN sm.quantity
    WHEN sm.movement_type = 'adjustment' THEN sm.quantity
    ELSE 0
  END), 0)) <= p.low_stock_threshold THEN TRUE ELSE FALSE END AS is_low_stock
FROM products p
LEFT JOIN stock_movements sm ON sm.product_id = p.id
WHERE p.is_active = TRUE
GROUP BY p.id;

-- Seller summary with financials
CREATE VIEW seller_summary AS
SELECT
  s.*,
  COALESCE(SUM(sm.quantity * sm.unit_price) FILTER (WHERE sm.movement_type = 'distributed'), 0) AS total_distributed_value,
  COALESCE(SUM(sm.quantity) FILTER (WHERE sm.movement_type = 'distributed'), 0) AS total_distributed_qty,
  COALESCE(SUM(sm.quantity * sm.unit_price) FILTER (WHERE sm.movement_type = 'returned'), 0) AS total_returned_value,
  COALESCE(SUM(p.amount), 0) AS total_collected,
  GREATEST(0,
    COALESCE(SUM(sm.quantity * sm.unit_price) FILTER (WHERE sm.movement_type = 'distributed'), 0) -
    COALESCE(SUM(sm.quantity * sm.unit_price) FILTER (WHERE sm.movement_type = 'returned'), 0) -
    COALESCE(SUM(p.amount), 0)
  ) AS outstanding_balance
FROM sellers s
LEFT JOIN stock_movements sm ON sm.seller_id = s.id
LEFT JOIN payments p ON p.seller_id = s.id
GROUP BY s.id;

-- Daily revenue (last 90 days)
CREATE VIEW daily_revenue AS
SELECT
  payment_date::DATE AS date,
  COUNT(*) AS transaction_count,
  SUM(amount) AS total_amount,
  SUM(amount) FILTER (WHERE payment_method = 'cash') AS cash_amount,
  SUM(amount) FILTER (WHERE payment_method = 'eft') AS eft_amount
FROM payments
WHERE payment_date >= CURRENT_DATE - INTERVAL '90 days'
GROUP BY payment_date::DATE
ORDER BY date DESC;

-- Dashboard KPIs function
CREATE OR REPLACE FUNCTION get_dashboard_kpis()
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'total_products',       (SELECT COUNT(*) FROM products WHERE is_active),
    'total_stock_value',    (SELECT COALESCE(SUM(total_stock * unit_price), 0) FROM products WHERE is_active),
    'low_stock_count',      (SELECT COUNT(*) FROM products WHERE is_active AND total_stock <= low_stock_threshold),
    'total_sellers',        (SELECT COUNT(*) FROM sellers WHERE is_active),
    'total_customers',      (SELECT COUNT(*) FROM customers WHERE is_active),
    'total_collected',      (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE created_at >= DATE_TRUNC('month', NOW())),
    'total_outstanding',    (SELECT COALESCE(SUM(outstanding_balance), 0) FROM seller_summary WHERE is_active),
    'today_revenue',        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE payment_date = CURRENT_DATE),
    'week_revenue',         (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE payment_date >= CURRENT_DATE - 7),
    'month_revenue',        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE payment_date >= DATE_TRUNC('month', CURRENT_DATE)),
    'unread_alerts',        (SELECT COUNT(*) FROM alerts WHERE NOT is_read),
    'active_employees',     (SELECT COUNT(*) FROM profiles WHERE is_active)
  ) INTO result;
  RETURN result;
END;
$$;

-- =============================================================================
-- TRIGGERS
-- =============================================================================

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

CREATE TRIGGER trg_products_updated_at  BEFORE UPDATE ON products  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_sellers_updated_at   BEFORE UPDATE ON sellers   FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_customers_updated_at BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_payments_updated_at  BEFORE UPDATE ON payments  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_profiles_updated_at  BEFORE UPDATE ON profiles  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Auto-create alert when stock goes low
CREATE OR REPLACE FUNCTION check_low_stock()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  prod RECORD;
BEGIN
  SELECT * INTO prod FROM products WHERE id = NEW.product_id;
  IF prod.total_stock <= prod.low_stock_threshold THEN
    INSERT INTO alerts (type, severity, title, message, entity_type, entity_id)
    VALUES (
      'low_stock', 'warning',
      'Low stock: ' || prod.name,
      prod.name || ' has only ' || prod.total_stock || ' units remaining (threshold: ' || prod.low_stock_threshold || ')',
      'product', prod.id
    )
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_check_low_stock
AFTER INSERT OR UPDATE ON stock_movements
FOR EACH ROW EXECUTE FUNCTION check_low_stock();

-- Auto-update product total_stock on movement
CREATE OR REPLACE FUNCTION apply_stock_movement()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE products
  SET total_stock = total_stock + CASE
    WHEN NEW.movement_type IN ('received') THEN NEW.quantity
    WHEN NEW.movement_type = 'returned' THEN NEW.quantity
    WHEN NEW.movement_type = 'adjustment' THEN NEW.quantity
    WHEN NEW.movement_type IN ('distributed', 'damaged', 'sale') THEN -NEW.quantity
    ELSE 0
  END
  WHERE id = NEW.product_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_apply_stock_movement
AFTER INSERT ON stock_movements
FOR EACH ROW EXECUTE FUNCTION apply_stock_movement();

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================
ALTER TABLE profiles        ENABLE ROW LEVEL SECURITY;
ALTER TABLE products        ENABLE ROW LEVEL SECURITY;
ALTER TABLE sellers         ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers       ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments        ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs   ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts          ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

-- Helper function: get current user role
CREATE OR REPLACE FUNCTION current_user_role()
RETURNS user_role LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$;

-- Helper function: is admin (owner or manager)
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT role IN ('owner', 'manager') FROM profiles WHERE id = auth.uid();
$$;

-- Profiles: users see own, admins see all
CREATE POLICY "profiles_select" ON profiles FOR SELECT USING (
  id = auth.uid() OR is_admin()
);
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE USING (id = auth.uid());
CREATE POLICY "profiles_admin_all"  ON profiles FOR ALL   USING (is_admin());

-- Products: all authenticated can view; only admin/warehouse can write
CREATE POLICY "products_select" ON products FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "products_write"  ON products FOR ALL    USING (current_user_role() IN ('owner','manager','warehouse_staff'));

-- Sellers: all authenticated view; admin/sales write
CREATE POLICY "sellers_select" ON sellers FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "sellers_write"  ON sellers FOR ALL    USING (current_user_role() IN ('owner','manager','sales_staff'));

-- Customers: all authenticated
CREATE POLICY "customers_all"  ON customers FOR ALL USING (auth.role() = 'authenticated');

-- Stock movements: all can view; sales/warehouse write
CREATE POLICY "movements_select" ON stock_movements FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "movements_insert" ON stock_movements FOR INSERT WITH CHECK (current_user_role() IN ('owner','manager','sales_staff','warehouse_staff'));

-- Payments: all can view; sales/manager write
CREATE POLICY "payments_select" ON payments FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "payments_write"  ON payments FOR ALL    USING (current_user_role() IN ('owner','manager','sales_staff'));

-- Activity logs: all can view own; admins see all
CREATE POLICY "logs_select"  ON activity_logs FOR SELECT USING (user_id = auth.uid() OR is_admin());
CREATE POLICY "logs_insert"  ON activity_logs FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Alerts: all authenticated
CREATE POLICY "alerts_all" ON alerts FOR ALL USING (auth.role() = 'authenticated');

-- Settings: all view; only owner writes
CREATE POLICY "settings_select" ON system_settings FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "settings_write"  ON system_settings FOR ALL    USING (current_user_role() = 'owner');

-- =============================================================================
-- SEED DATA
-- =============================================================================

-- Products
INSERT INTO products (name, sku, barcode, category, unit_cost, unit_price, total_stock, low_stock_threshold) VALUES
  ('Classic Crew Shirt',      'SHT-CRW-001', '6001234567890', 'Shirts',       15.00,  25.00, 1000, 100),
  ('Premium Crew Shirt',      'SHT-CRW-002', '6001234567891', 'Shirts',       20.00,  35.00,  200,  40),
  ('Zip-Up Sweater',          'SWT-ZIP-001', '6001234567892', 'Sweaters',     45.00,  80.00,  100,  15),
  ('Varsity Jacket',          'JKT-VAR-001', '6001234567893', 'Jackets',      90.00, 150.00,   50,  10),
  ('2-Piece Kids Set (3-5y)', 'KDS-2PC-001', '6001234567894', 'Kids Sets',    35.00,  60.00,  250,  30),
  ('2-Piece Kids Set (6-8y)', 'KDS-2PC-002', '6001234567895', 'Kids Sets',    35.00,  60.00,  150,  25),
  ('Classic Polo Shirt',      'PLO-CLS-001', '6001234567896', 'Polo Shirts',  20.00,  35.00,  100,  15),
  ('Premium Polo Shirt',      'PLO-PRM-001', '6001234567897', 'Polo Shirts',  28.00,  50.00,   80,  12);

-- Sellers
INSERT INTO sellers (name, phone, location, avatar_color) VALUES
  ('Eunice',   '+27 71 234 5678', 'Soweto',     '#2563eb'),
  ('Mike',     '+27 82 345 6789', 'Tembisa',    '#059669'),
  ('Mpho',     '+27 73 456 7890', 'Mamelodi',   '#7c3aed'),
  ('Ma Otty',  '+27 64 567 8901', 'Katlehong',  '#d97706'),
  ('Pabalelo', '+27 79 678 9012', 'Soshanguve', '#dc2626');
