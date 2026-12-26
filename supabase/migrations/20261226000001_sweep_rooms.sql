-- Rooms nobody has touched for a day go away. The privacy page promises this.
create extension if not exists pg_cron;
select cron.schedule('sweep-rooms', '17 * * * *', $$delete from public.rooms where updated_at < now() - interval '1 day'$$);
