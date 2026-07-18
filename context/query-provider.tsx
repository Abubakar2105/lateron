"use client"
import {QueryClient,QueryClientProvider } from "@tanstack/react-query"
import { useState } from "react"

export function QueryProvider({children}: {children: React.ReactNode}) {
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        // Treat data as fresh for 1 min — kills the refetch-on-every-mount
                        // and refetch-on-focus storm caused by the default staleTime of 0.
                        staleTime: 60_000,
                        gcTime: 5 * 60_000,
                        refetchOnWindowFocus: false,
                        retry: 1,
                    },
                },
            })
    );

    return (
        <QueryClientProvider client = {queryClient}>{children}</QueryClientProvider>
    );
}