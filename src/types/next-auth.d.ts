import "next-auth";
import "next-auth/jwt";
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    id: string;
    role: "SUPER_ADMIN" | "CONTENT_ADMIN" | "ADMISSION_MANAGER";
  }

  interface Session {
    user: {
      id: string;
      role: "SUPER_ADMIN" | "CONTENT_ADMIN" | "ADMISSION_MANAGER";
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: "SUPER_ADMIN" | "CONTENT_ADMIN" | "ADMISSION_MANAGER";
  }
}
