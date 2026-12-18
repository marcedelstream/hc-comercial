-- ============================================================
-- AVISOS DE STOCK ("Avisarme cuando haya stock")
-- Ejecutar una vez en Supabase → SQL Editor.
-- Sin esta tabla, el formulario de la tienda muestra un error amable
-- y sugiere consultar por WhatsApp; el resto del sitio funciona igual.
-- ============================================================
CREATE TABLE IF NOT EXISTS stock_alerts (
  id             SERIAL PRIMARY KEY,
  product_id     INTEGER REFERENCES products(id) ON DELETE CASCADE,
  customer_name  TEXT,
  contact        TEXT NOT NULL,          -- WhatsApp / teléfono o email
  notified       BOOLEAN DEFAULT false,
  notified_at    TIMESTAMPTZ,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stock_alerts_product  ON stock_alerts(product_id);
CREATE INDEX IF NOT EXISTS idx_stock_alerts_notified ON stock_alerts(notified);

-- Solo el servidor (service role) lee y escribe: los datos de contacto no son públicos
ALTER TABLE stock_alerts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "admin_stock_alerts" ON stock_alerts;
CREATE POLICY "admin_stock_alerts" ON stock_alerts FOR ALL USING (auth.role() = 'service_role');
