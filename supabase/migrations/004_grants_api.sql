-- permissões para a service_role (usada pela api)

grant usage on schema public to service_role;

grant select, insert, update, delete on
  public.profiles,
  public.categories,
  public.locations,
  public.events
to service_role;

grant select on public.events_with_details to service_role;

grant usage, select on all sequences in schema public to service_role;

revoke all on public.profiles, public.categories, public.locations, public.events, public.events_with_details
  from anon, authenticated;
