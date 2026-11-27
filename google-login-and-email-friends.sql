-- شغّل الملف ده مرة واحدة في Supabase: SQL Editor → New query → Run
-- بيضيف إرسال طلب صداقة بالإيميل (Gmail). لازم صاحبك يكون دخل اللعبة مرة واحدة على الأقل (عنده profile).

create or replace function public.add_friend_by_email(p_email text)
returns text
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_me    uuid := auth.uid();
  v_other uuid;
  v_row   public.friendships%rowtype;
begin
  if v_me is null then
    raise exception 'not authenticated';
  end if;

  select u.id into v_other
  from auth.users u
  join public.profiles p on p.id = u.id
  where lower(u.email) = lower(trim(p_email))
  limit 1;

  if v_other is null then return 'notfound'; end if;
  if v_other = v_me   then return 'self';     end if;

  select * into v_row
  from public.friendships
  where (requester = v_me and addressee = v_other)
     or (requester = v_other and addressee = v_me)
  limit 1;

  if found then
    if v_row.status = 'accepted' then return 'already'; end if;
    if v_row.requester = v_me    then return 'pending'; end if;
    update public.friendships set status = 'accepted' where id = v_row.id;
    return 'accepted';
  end if;

  insert into public.friendships (requester, addressee, status)
  values (v_me, v_other, 'pending');
  return 'sent';
end;
$$;

revoke all on function public.add_friend_by_email(text) from public, anon;
grant execute on function public.add_friend_by_email(text) to authenticated;
