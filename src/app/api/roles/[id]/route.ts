import { NextResponse, type NextRequest } from 'next/server';
import { createActivityLog, getStoreState, saveStoreState } from '@/lib/db';
import { requireActor, scopeStateForActor } from '@/lib/rbac';
import { ALLOWED_PERMISSION_KEYS, parseJsonObject } from '@/lib/security';
import { PERMISSIONS_META } from '@/data/seedData';
import type { PermissionKey } from '@/types/pulseadmin';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const state = await getStoreState();
    const auth = requireActor(request, state, 'super_admin');
    if (auth.errorResponse) return auth.errorResponse;
    const { actor } = auth;
    const session = actor.session;

    const parsed = await parseJsonObject(request);
    if (parsed.error) return parsed.error;
    const body = parsed.data;
    const target = state.roles.find((r) => r.id === id);

    if (!target) {
      return NextResponse.json({ error: 'Rôle introuvable.' }, { status: 404 });
    }
    if (target.isSystem) {
      return NextResponse.json({ error: 'Ce rôle système est verrouillé.' }, { status: 403 });
    }

    if (body.action === 'toggle_permission') {
      const permission = body.permission as PermissionKey;
      if (typeof permission !== 'string' || !ALLOWED_PERMISSION_KEYS.has(permission)) {
        return NextResponse.json({ error: 'Clé de permission invalide.' }, { status: 400 });
      }
      const nextVal = !target.permissions[permission];
      const permLabel = PERMISSIONS_META.find((p) => p.key === permission)?.title ?? permission;

      state.roles = state.roles.map((r) =>
        r.id === id ? { ...r, permissions: { ...r.permissions, [permission]: nextVal } } : r
      );
      const log = createActivityLog(session, {
        verb: 'a mis à jour les droits du rôle',
        targetName: target.name,
        subtitle: `Permission « ${permLabel} » ${nextVal ? 'activée' : 'désactivée'}`,
        category: 'Rôles',
        changeFrom: nextVal ? 'Désactivé' : 'Activé',
        changeTo: nextVal ? 'Activé' : 'Désactivé',
        reason: `Droit « ${permLabel} » ${nextVal ? 'accordé' : 'retiré'}`,
      });
      state.logs = [log, ...state.logs];
      state.notifAllRead = false;
      const nextState = await saveStoreState(state);
      return NextResponse.json({ success: true, state: scopeStateForActor(nextState, actor) });
    }

    if (body.action === 'rename') {
      const clean = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : '';
      if (!clean) {
        return NextResponse.json({ error: 'Nom de rôle invalide.' }, { status: 400 });
      }
      state.roles = state.roles.map((r) => (r.id === id ? { ...r, name: clean } : r));
      state.users = state.users.map((u) => (u.roleId === id ? { ...u, roleLabel: clean } : u));
      const log = createActivityLog(session, {
        verb: 'a renommé le rôle',
        targetName: clean,
        subtitle: `Ancien nom : ${target.name}`,
        category: 'Rôles',
        changeFrom: target.name,
        changeTo: clean,
      });
      state.logs = [log, ...state.logs];
      state.notifAllRead = false;
      const nextState = await saveStoreState(state);
      return NextResponse.json({ success: true, state: scopeStateForActor(nextState, actor) });
    }

    return NextResponse.json({ error: 'Action rôle inconnue.' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const state = await getStoreState();
    const auth = requireActor(request, state, 'super_admin');
    if (auth.errorResponse) return auth.errorResponse;
    const { actor } = auth;
    const session = actor.session;

    const target = state.roles.find((r) => r.id === id);

    if (!target) {
      return NextResponse.json({ error: 'Rôle introuvable.' }, { status: 404 });
    }
    if (target.isSystem || target.isDefault) {
      return NextResponse.json(
        { error: 'Ce rôle protégé ne peut pas être supprimé.' },
        { status: 403 }
      );
    }

    state.roles = state.roles.filter((r) => r.id !== id);
    state.users = state.users.map((u) =>
      u.roleId === id
        ? { ...u, roleId: 'user', roleLabel: 'Utilisateur', sessionVersion: (u.sessionVersion ?? 0) + 1 }
        : u
    );
    const log = createActivityLog(session, {
      verb: 'a supprimé le rôle',
      targetName: target.name,
      subtitle: 'Membres réassignés au rôle Utilisateur',
      category: 'Rôles',
      changeFrom: target.name,
      changeTo: 'Supprimé',
    });
    state.logs = [log, ...state.logs];
    state.notifAllRead = false;
    const nextState = await saveStoreState(state);

    return NextResponse.json({
      success: true,
      deletedName: target.name,
      state: scopeStateForActor(nextState, actor),
    });
  } catch {
    return NextResponse.json(
      { error: 'Service temporairement indisponible.' },
      { status: 503 }
    );
  }
}
