import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { modules } from '@/extensions/registry';
import type { AdminModule, ModuleRequirement } from '@/extensions/types';
import { fetchCASEManagementAPI } from '@/utils/server/fetch-case-management-api';
import type { ManagementUserAppRole } from './data/userManagementAPI';

type Access = 'logged-out' | 'denied' | 'allowed';

export const getModule = (moduleId: string): AdminModule => {
    const mod = modules.find((m) => m.id === moduleId);
    if (!mod) {
        throw new Error(`Unknown admin module "${moduleId}": add it to extensions/registry.ts`);
    }
    return mod;
}

/** The module whose pages contain `pathname`, if any. */
export const findModuleForPath = (pathname: string): AdminModule | undefined => {
    return modules.find((m) => pathname === m.href || pathname.startsWith(m.href + '/'));
}

export const meetsRequirement = (
    user: { isAdmin: boolean; appRoles?: Array<ManagementUserAppRole> | null },
    requires: ModuleRequirement,
): boolean => {
    if (user.isAdmin) {
        return true;
    }
    if (requires === 'admin') {
        return false;
    }
    return (user.appRoles ?? []).some((r) => r.appName === requires.appName && r.role === requires.role);
}

/** The installed modules that the holder of `accessToken` may use; none when it's missing. */
export const getModulesForToken = async (accessToken?: string): Promise<Array<AdminModule>> => {
    if (modules.length === 0 || !accessToken) {
        return [];
    }
    const resp = await fetchCASEManagementAPI('/v1/auth/permissions', accessToken, { revalidate: 0 });
    if (resp.status !== 200) {
        console.error(`Failed to fetch permissions: ${resp.status} - ${resp.body?.error}`);
        return [];
    }
    const user = { isAdmin: resp.body.isAdmin === true, appRoles: resp.body.appRoles };
    return modules.filter((m) => meetsRequirement(user, m.requires));
}

/** Whether the holder of `accessToken` may use `mod`. Also used by `proxy.ts`. */
export const checkModuleAccess = async (mod: AdminModule, accessToken?: string): Promise<Access> => {
    if (!accessToken) {
        return 'logged-out';
    }
    const allowed = await getModulesForToken(accessToken);
    return allowed.some((m) => m.id === mod.id) ? 'allowed' : 'denied';
}

/** The installed modules the current user may use; none when logged out. */
export const getAccessibleModules = async (): Promise<Array<AdminModule>> => {
    if (modules.length === 0) {
        return [];
    }
    const session = await auth();
    return getModulesForToken(session?.CASEaccessToken);
}

/** For endpoints and server actions: whether the current user may use the module. Answer with 403 when not. */
export const hasModuleAccess = async (moduleId: string): Promise<boolean> => {
    const mod = getModule(moduleId);
    const session = await auth();
    return (await checkModuleAccess(mod, session?.CASEaccessToken)) === 'allowed';
}

/**
 * For module pages: redirects to the login page when logged out, and to
 * `/auth/module-access-required` when the user doesn't meet the module's requirement.
 * `proxy.ts` already checks every request under the module's `href`; this keeps a page safe
 * even so. It doesn't cover endpoints or server actions: check those with `hasModuleAccess`.
 */
export const requireModuleAccess = async (moduleId: string): Promise<AdminModule> => {
    const mod = getModule(moduleId);
    const session = await auth();
    const access = await checkModuleAccess(mod, session?.CASEaccessToken);
    if (access === 'logged-out') {
        redirect(`/auth/login?callback=${encodeURIComponent(mod.href)}`);
    }
    if (access === 'denied') {
        redirect('/auth/module-access-required');
    }
    return mod;
}
