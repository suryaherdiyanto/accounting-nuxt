declare module '#auth-utils' {
  interface User {
    // hashid, see server/utils/hashid.ts
    id: string
    email: string
  }
}

export {}
