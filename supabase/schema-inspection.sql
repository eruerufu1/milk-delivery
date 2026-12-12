-- Sangam Milk Delivery: read-only database inspection
-- Paste this into Supabase Dashboard > SQL Editor and click Run.
-- This script only reads schema metadata. It does NOT change customer data or settings.

-- 1) Columns and data types for the app tables
select
  table_name,
  ordinal_position,
  column_name,
  data_type,
  udt_name,
  is_nullable,
  column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in (
    'profiles',
    'products',
    'wallets',
    'wallet_transactions',
    'orders',
    'order_items',
    'admin_users'
  )
order by table_name, ordinal_position;

-- 2) Primary keys, foreign keys, unique constraints and check constraints
select
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type,
  kcu.column_name,
  ccu.table_name as referenced_table,
  ccu.column_name as referenced_column,
  checkc.check_clause
from information_schema.table_constraints tc
left join information_schema.key_column_usage kcu
  on tc.constraint_schema = kcu.constraint_schema
 and tc.constraint_name = kcu.constraint_name
 and tc.table_name = kcu.table_name
left join information_schema.constraint_column_usage ccu
  on tc.constraint_schema = ccu.constraint_schema
 and tc.constraint_name = ccu.constraint_name
left join information_schema.check_constraints checkc
  on tc.constraint_schema = checkc.constraint_schema
 and tc.constraint_name = checkc.constraint_name
where tc.constraint_schema = 'public'
  and tc.table_name in (
    'profiles',
    'products',
    'wallets',
    'wallet_transactions',
    'orders',
    'order_items',
    'admin_users'
  )
order by tc.table_name, tc.constraint_type, tc.constraint_name;

-- 3) Existing public functions used by the app (names and argument signatures)
select
  p.proname as function_name,
  pg_get_function_identity_arguments(p.oid) as arguments,
  pg_get_function_result(p.oid) as return_type,
  p.prosecdef as security_definer
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'is_admin',
    'admin_update_order_status',
    'admin_approve_recharge',
    'admin_reject_recharge'
  )
order by p.proname;

-- 4) Row-level security status and policies for the app tables
select
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in (
    'profiles',
    'products',
    'wallets',
    'wallet_transactions',
    'orders',
    'order_items',
    'admin_users'
  )
order by c.relname;

select
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
from pg_policies
where schemaname = 'public'
  and tablename in (
    'profiles',
    'products',
    'wallets',
    'wallet_transactions',
    'orders',
    'order_items',
    'admin_users'
  )
order by tablename, policyname;
