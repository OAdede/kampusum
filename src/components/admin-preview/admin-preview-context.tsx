"use client";

import { createContext, useContext } from "react";

const AdminPreviewContext = createContext(false);

export function AdminPreviewProvider({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <AdminPreviewContext.Provider value={active}>
      {children}
    </AdminPreviewContext.Provider>
  );
}

export function useAdminPreview(): boolean {
  return useContext(AdminPreviewContext);
}
