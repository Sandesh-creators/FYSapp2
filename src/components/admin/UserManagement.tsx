"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, Badge, Button, EmptyState, Select, Input } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { humanize, fmtDate } from "@/lib/utils";

type UserRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  verificationStatus: string | null;
  createdAt: string;
  banned: boolean;
  _count: { ticketsAsCustomer: number; ticketsAsProfessional: number; credentials: number };
};

export function UserManagement() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [acting, setActing] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState("");

  async function load() {
    const params = new URLSearchParams();
    if (roleFilter) params.set("role", roleFilter);
    const res = await fetch(`/api/admin/users?${params}`);
    const data = await res.json();
    setUsers(data.users ?? []);
  }

  useEffect(() => {
    load();
  }, [roleFilter]);

  async function banUser(id: string) {
    const reason = prompt("Ban reason (optional):");
    if (reason === null) return;
    setActing(id);
    await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ban", reason }),
    });
    load();
    setActing(null);
  }

  async function unbanUser(id: string) {
    setActing(id);
    await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "unban" }),
    });
    load();
    setActing(null);
  }

  async function deleteUser(id: string) {
    if (!confirm("Delete this user permanently? This cannot be undone.")) return;
    setActing(id);
    await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
    load();
    setActing(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-end gap-3">
        <div className="w-full sm:w-48">
          <label className="mb-1.5 block text-sm font-medium text-slate-700">Filter by role</label>
          <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="">All roles</option>
            <option value="CUSTOMER">Customer</option>
            <option value="PROFESSIONAL">Professional</option>
            <option value="ADMIN">Admin</option>
          </Select>
        </div>
      </div>

      {users.length === 0 ? (
        <EmptyState title="No users found" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50">
              <tr>
                <th className="px-4 py-2.5 text-xs font-semibold text-slate-400">User</th>
                <th className="px-4 py-2.5 text-xs font-semibold text-slate-400">Role</th>
                <th className="px-4 py-2.5 text-xs font-semibold text-slate-400">Status</th>
                <th className="px-4 py-2.5 text-xs font-semibold text-slate-400">Tickets</th>
                <th className="px-4 py-2.5 text-xs font-semibold text-slate-400">Joined</th>
                <th className="px-4 py-2.5 text-xs font-semibold text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-slate-800">{u.name}</p>
                      <p className="text-xs text-slate-400">{u.email}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={u.role === "ADMIN" ? "purple" : u.role === "PROFESSIONAL" ? "brand" : "slate"}>
                      {humanize(u.role)}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {u.role === "PROFESSIONAL" ? (
                      <Badge tone={
                        u.verificationStatus === "VERIFIED" ? "green" :
                        u.verificationStatus === "REJECTED" ? "red" : "amber"
                      }>
                        {humanize(u.verificationStatus ?? "PENDING")}
                      </Badge>
                    ) : u.banned ? (
                      <Badge tone="red">Banned</Badge>
                    ) : (
                      <Badge tone="green">Active</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {u._count.ticketsAsCustomer + u._count.ticketsAsProfessional}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-400">{fmtDate(u.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      {u.role !== "ADMIN" && (
                        u.banned ? (
                          <Button size="sm" variant="outline" onClick={() => unbanUser(u.id)} disabled={acting === u.id}>
                            Unban
                          </Button>
                        ) : (
                          <Button size="sm" variant="danger" onClick={() => banUser(u.id)} disabled={acting === u.id}>
                            Ban
                          </Button>
                        )
                      )}
                      {u.role !== "ADMIN" && (
                        <Button size="sm" variant="ghost" onClick={() => deleteUser(u.id)} disabled={acting === u.id}>
                          Delete
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
