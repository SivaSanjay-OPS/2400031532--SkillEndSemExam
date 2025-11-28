import React, { useEffect, useState } from 'react';



export default function StudentTable({
  apiUrl = 'https://jsonplaceholder.typicode.com/users',
  useAxios = false,
  pageSize = 5,
}) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [stamp, setStamp] = useState(0); // used for manual refresh

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);

      try {
        let data;

        if (useAxios) {
          const axios = (await import('axios')).default;
          const res = await axios.get(apiUrl, { signal: controller.signal });
          data = res.data;
        } else {
          const res = await fetch(apiUrl, { signal: controller.signal });
          if (!res.ok) throw new Error(`Network error: ${res.status}`);
          data = await res.json();
        }

        if (!cancelled) {
          // Normalize typical responses
          if (Array.isArray(data)) setStudents(data);
          else if (data && Array.isArray(data.data)) setStudents(data.data);
          else if (data && Array.isArray(data.users)) setStudents(data.users);
          else if (data && typeof data === 'object') {
            // If it's a single object, wrap it
            if (Object.keys(data).length === 0) setStudents([]);
            else setStudents([data]);
          } else setStudents([]);
        }
      } catch (err) {
        if (!cancelled) {
          if (err.name === 'CanceledError' || err.name === 'AbortError') {
          } else {
            // axios cancel may have different shapes
            const msg = err?.message ?? String(err);
            setError(msg);
            setStudents([]);
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [apiUrl, useAxios, stamp]);

  // filtering + pagination
  const filtered = students.filter((s) => {
    if (!query) return true;
    const q = query.toLowerCase();
    const name = (s.name || s.username || '').toLowerCase();
    const email = (s.email || '').toLowerCase();
    const phone = (s.phone || '').toLowerCase();
    return name.includes(q) || email.includes(q) || phone.includes(q);
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageSafe = Math.min(Math
