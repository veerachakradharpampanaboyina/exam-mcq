'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function Home() {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadExams() {
      try {
        const res = await fetch('/api/exams');
        if (!res.ok) throw new Error('Failed to load exams');
        const data = await res.json();
        setExams(data);
      } catch (err) {
        setError('Failed to load available exams.');
      } finally {
        setLoading(false);
      }
    }
    loadExams();
  }, []);

  return (
    <div className="container">
      <div className="card">
        <h1>Available Exams</h1>
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: '2.5rem' }}>
          Select an exam below to begin your test
        </p>

        {loading ? (
          <p style={{ textAlign: 'center' }}>Loading available exams...</p>
        ) : error ? (
          <div className="message error">{error}</div>
        ) : exams.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', border: '1px dashed var(--border-color)', borderRadius: '16px' }}>
            <p>No exams available at the moment.</p>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
              Ask your teacher to upload a test.
            </p>
          </div>
        ) : (
          <div className="list-container">
            {exams.map((exam) => (
              <Link 
                key={exam} 
                href={`/quiz?examName=${encodeURIComponent(exam)}`}
                className="list-item"
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: '600', fontSize: '1.1rem' }}>{exam}</span>
                  <span style={{ color: 'var(--primary)', fontSize: '0.875rem' }}>Start Exam →</span>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div style={{ marginTop: '3rem', textAlign: 'center' }}>
          <Link href="/teacher" scroll={false} style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.875rem' }} className="hover-link">
            Are you a teacher? <span style={{ color: 'var(--primary)', fontWeight: '600' }}>Access Portal</span>
          </Link>
        </div>
      </div>
      
      <style jsx>{`
        .hover-link:hover {
          color: var(--primary) !important;
        }
      `}</style>
    </div>
  );
}
