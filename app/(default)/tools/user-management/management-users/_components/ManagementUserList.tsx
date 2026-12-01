'use client';

import React from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import ListItem, { ManagementUser } from './ListItem';
import { toDate } from '@/lib/format-date';

type SortOption = 'name' | 'lastActivity';

const SORT_PARAM = 'sort';

const parseSortOption = (value: string | null): SortOption => {
    return value === 'lastActivity' ? 'lastActivity' : 'name';
};

// Fixed locale, so the server and the browser render the same order.
const compareByName = (a: ManagementUser, b: ManagementUser) => a.username.localeCompare(b.username, 'en');

// Most recent login first; users who never logged in at the end, by name.
const compareByLastActivity = (a: ManagementUser, b: ManagementUser) => {
    const ta = a.lastLoginAt ? toDate(a.lastLoginAt)?.getTime() : undefined;
    const tb = b.lastLoginAt ? toDate(b.lastLoginAt)?.getTime() : undefined;
    if (ta === undefined && tb === undefined) {
        return compareByName(a, b);
    }
    if (ta === undefined) {
        return 1;
    }
    if (tb === undefined) {
        return -1;
    }
    return tb - ta || compareByName(a, b);
};

interface ManagementUserListProps {
    users: ManagementUser[];
}

const ManagementUserList: React.FC<ManagementUserListProps> = ({ users }) => {
    const searchParams = useSearchParams();
    const pathname = usePathname();
    const sort = parseSortOption(searchParams.get(SORT_PARAM));

    const sortedUsers = React.useMemo(() => {
        return [...users].sort(sort === 'lastActivity' ? compareByLastActivity : compareByName);
    }, [users, sort]);

    const onSortChange = (value: string) => {
        const params = new URLSearchParams(searchParams);
        if (value === 'name') {
            params.delete(SORT_PARAM);
        } else {
            params.set(SORT_PARAM, value);
        }
        const query = params.toString();
        // Update the URL without a navigation: the users are already loaded, so
        // re-rendering the page on the server would only fetch them again.
        window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname);
    };

    return (
        <div className='space-y-2'>
            <div className='flex items-center justify-end gap-2'>
                <Label htmlFor='management-users-sort' className='text-sm text-neutral-600'>Sort by</Label>
                <Select value={sort} onValueChange={onSortChange}>
                    <SelectTrigger id='management-users-sort' className='w-44'>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value='name'>Name (A–Z)</SelectItem>
                        <SelectItem value='lastActivity'>Last activity</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <ul className='divide-y divide-black/10'>
                {sortedUsers.map((user) => (
                    <ListItem key={user.id} user={user} />
                ))}
            </ul>
        </div>
    );
};

export default ManagementUserList;
