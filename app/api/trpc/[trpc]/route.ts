import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { createContext } from '@/lib/trpc/context';
import { appRouter } from '@/lib/trpc/routers/_app';

const handler = (req: Request) =>
    fetchRequestHandler({
        endpoint: '/api/trpc',
        req,
        router: appRouter,
        createContext,
        onError({ error, path }) {
            if (error.code === 'INTERNAL_SERVER_ERROR') {
                console.error(`tRPC ${path ?? '<no path>'} failed:`, error);
            }
        },
    });

export { handler as GET, handler as POST };
