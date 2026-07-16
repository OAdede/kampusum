ALTER TABLE "report_evidence"
  ADD COLUMN "integritySignature" TEXT,
  ADD COLUMN "signatureVersion" INTEGER NOT NULL DEFAULT 1;

CREATE OR REPLACE FUNCTION protect_report_evidence()
RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    RAISE EXCEPTION 'report evidence is immutable';
  END IF;
  IF OLD."retentionUntil" IS NULL OR OLD."retentionUntil" > CURRENT_TIMESTAMP THEN
    RAISE EXCEPTION 'report evidence retention period has not expired';
  END IF;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER report_evidence_immutable
BEFORE UPDATE OR DELETE ON "report_evidence"
FOR EACH ROW EXECUTE FUNCTION protect_report_evidence();
