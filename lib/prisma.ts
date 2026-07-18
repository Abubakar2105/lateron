import { PrismaClient } from "./generated/prisma/client";

const globalForPrisma = global as unknown as {
  prisma: PrismaClient;
};

const prisma = globalForPrisma.prisma || new PrismaClient();

// Cache the client on `global` in ALL environments, production included. On a
// serverless platform each warm instance reuses one PrismaClient instead of
// constructing a new one (and opening a fresh connection pool) per module
// evaluation — one client per warm instance is the desired shape and keeps the
// MongoDB Atlas connection count bounded under concurrency.
//
// NOTE: the pool *size* itself is set via the connection string, not here — add
// `?maxPoolSize=<n>` (e.g. maxPoolSize=5) to DATABASE_URL to cap per-instance
// connections against the Atlas cluster's connection limit.
globalForPrisma.prisma = prisma;
export default prisma;
