
-- Vehicle identity is the normalized plate number, as approved for this project.
CREATE TABLE IF NOT EXISTS vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_key TEXT NOT NULL UNIQUE,
  vehicle_code TEXT,
  plate_number TEXT NOT NULL,
  first_seen_at DATE NOT NULL,
  last_seen_at DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chip_number TEXT NOT NULL UNIQUE,
  first_seen_at DATE NOT NULL,
  last_seen_at DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS import_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), file_name TEXT NOT NULL,
  file_hash TEXT NOT NULL UNIQUE, snapshot_date DATE NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('PROCESSING','COMPLETED','FAILED')),
  total_rows INTEGER NOT NULL DEFAULT 0, valid_rows INTEGER NOT NULL DEFAULT 0,
  issue_count INTEGER NOT NULL DEFAULT 0, uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS weekly_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), import_batch_id UUID NOT NULL UNIQUE REFERENCES import_batches(id),
  snapshot_date DATE NOT NULL, is_baseline BOOLEAN NOT NULL DEFAULT false, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS vehicle_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), snapshot_id UUID NOT NULL REFERENCES weekly_snapshots(id),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id), vehicle_key TEXT NOT NULL, vehicle_code TEXT,
  plate_number TEXT NOT NULL, chip_id UUID REFERENCES chips(id), chip_number TEXT,
  is_present BOOLEAN NOT NULL DEFAULT true,
  change_type TEXT NOT NULL CHECK(change_type IN ('UNCHANGED','CHIP_REPLACED','NEW_VEHICLE','MISSING_VEHICLE','RETURNED_VEHICLE','DATA_ISSUE')),
  source_row INTEGER, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE(snapshot_id,vehicle_key)
);
CREATE INDEX IF NOT EXISTS idx_vehicle_snapshots_key_date ON vehicle_snapshots(vehicle_key,snapshot_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_snapshots_chip ON vehicle_snapshots(chip_number);
CREATE TABLE IF NOT EXISTS chip_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), vehicle_id UUID NOT NULL REFERENCES vehicles(id),
  old_chip_number TEXT NOT NULL, new_chip_number TEXT NOT NULL, event_date DATE NOT NULL,
  import_batch_id UUID NOT NULL REFERENCES import_batches(id), reason TEXT,
  reviewed_status TEXT NOT NULL DEFAULT 'PENDING' CHECK(reviewed_status IN ('PENDING','CONFIRMED','REJECTED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_chip_events_vehicle_date ON chip_events(vehicle_id,event_date DESC);
CREATE TABLE IF NOT EXISTS chip_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), chip_number TEXT NOT NULL REFERENCES chips(chip_number),
  from_vehicle_key TEXT, to_vehicle_key TEXT, detected_at DATE NOT NULL,
  import_batch_id UUID NOT NULL REFERENCES import_batches(id),
  confidence TEXT NOT NULL DEFAULT 'UNCONFIRMED' CHECK(confidence IN ('UNCONFIRMED','VERIFIED')), notes TEXT
);
CREATE TABLE IF NOT EXISTS anomaly_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), import_batch_id UUID REFERENCES import_batches(id),
  vehicle_id UUID REFERENCES vehicles(id), case_type TEXT NOT NULL,
  severity TEXT NOT NULL CHECK(severity IN ('NORMAL','WARNING','HIGH_PRIORITY')),
  title TEXT NOT NULL, details JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN','UNDER_REVIEW','CLOSED','DISMISSED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS import_issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), import_batch_id UUID NOT NULL REFERENCES import_batches(id),
  row_number INTEGER, issue_type TEXT NOT NULL, details TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS column_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), source_signature TEXT NOT NULL UNIQUE,
  sheet_name TEXT, vehicle_key_column TEXT NOT NULL, chip_number_column TEXT NOT NULL,
  vehicle_code_column TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY, value JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO system_settings(key,value) VALUES
 ('repeat_window_days','90'::jsonb), ('repeat_replacements_limit','2'::jsonb), ('short_interval_days','30'::jsonb)
ON CONFLICT(key) DO NOTHING;
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(), actor TEXT NOT NULL DEFAULT 'SYSTEM', action TEXT NOT NULL,
  entity_type TEXT NOT NULL, entity_id TEXT, details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
