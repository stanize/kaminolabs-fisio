"use client";

import { useEffect, useState } from "react";

type Therapist = {
  id: number;
  full_name: string;
  email: string;
  status: string;
};

export default function AdminPanel() {
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadTherapists() {
    const res = await fetch("/api/admin/therapists");
    const data = await res.json();
    setTherapists(data);
    setLoading(false);
  }

  async function approveTherapist(id: number) {
    await fetch("/api/admin/approve", {
      method: "POST",
      body: JSON.stringify({ id }),
    });

    loadTherapists();
  }

  useEffect(() => {
    loadTherapists();
  }, []);

  if (loading) return <p className="p-8">Loading...</p>;

  return (
    <main className="p-8">
      <h1 className="text-3xl font-bold mb-6">Pending Therapists</h1>

      {therapists.length === 0 && <p>No pending requests</p>}

      {therapists.map((t) => (
        <div
          key={t.id}
          className="mb-4 rounded border p-4 flex justify-between items-center"
        >
          <div>
            <p className="font-semibold">{t.full_name}</p>
            <p className="text-sm text-gray-500">{t.email}</p>
          </div>

          {t.status === "pending" && (
            <button
              onClick={() => approveTherapist(t.id)}
              className="bg-green-500 text-white px-4 py-2 rounded"
            >
              Approve
            </button>
          )}
        </div>
      ))}
    </main>
  );
}