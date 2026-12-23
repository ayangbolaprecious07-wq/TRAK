-- Remove the retired writing feature's database fields and usage history.
-- Apply after deploying the updated application. This removes legacy metadata.
ALTER TABLE public.logbook_entries DROP COLUMN IF EXISTS ai_assisted;
ALTER TABLE public.reports DROP COLUMN IF EXISTS ai_assisted;
DROP TABLE IF EXISTS public.ai_usage_logs;
