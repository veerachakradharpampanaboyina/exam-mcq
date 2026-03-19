'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function Result() {
  const [result, setResult] = useState(null);

  useEffect(() => {
    const data = localStorage.getItem('quizResult');
    if (data) {
      setResult(JSON.parse(data));
    }
  }, []);

  if (!result) {
    return (
      <div className="container">
        <div className="card">
          <h1>No Result Found</h1>
          <p style={{ textAlign: 'center', marginBottom: '2rem' }}>Please take the quiz first.</p>
          <Link href="/" className="btn">Go to Exams</Link>
        </div>
      </div>
    );
  }

  const scorePercentage = (result.score / result.total) * 100;

  return (
    <div className="container" style={{ maxWidth: '750px' }}>
      <div className="card">
        <h1>Official Score</h1>
        <div className="score-display">
          <div className="score-value">{result.score}</div>
          <div className="score-label">out of {result.total}</div>
          <div style={{ marginTop: '0.5rem', fontWeight: '700', color: scorePercentage >= 60 ? 'var(--success)' : 'var(--danger)' }}>
            {scorePercentage.toFixed(1)}%
          </div>
        </div>

        <div className="list-container">
          {result.answers.map((ans, index) => {
            const isCorrect = ans.student === ans.correct;
            return (
              <div key={index} className={`question-block ${isCorrect ? 'correct' : 'wrong'}`} style={{ 
                borderLeft: `6px solid ${isCorrect ? 'var(--success)' : 'var(--danger)'}`,
                padding: '1.5rem',
                background: isCorrect ? 'rgba(16, 185, 129, 0.05)' : 'rgba(239, 68, 68, 0.05)',
                marginBottom: '1rem'
              }}>
                <div className="question-text" style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>
                  <span style={{ marginRight: '0.5rem' }}>Q{index + 1}:</span>
                  {ans.q}
                </div>
                
                <div style={{ display: 'flex', gap: '2rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  <div>
                    Your: <strong style={{ color: isCorrect ? 'var(--success)' : 'var(--danger)' }}>{ans.student || 'N/A'}</strong>
                  </div>
                  {!isCorrect && (
                    <div>
                      Correct: <strong style={{ color: 'var(--success)' }}>{ans.correct}</strong>
                    </div>
                  )}
                  <div style={{ marginLeft: 'auto', fontWeight: '600', color: isCorrect ? 'var(--success)' : 'var(--danger)' }}>
                    {isCorrect ? '✅ Correct' : '❌ Wrong'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: '3rem', textAlign: 'center' }}>
          <Link href="/" className="btn" style={{ width: 'auto', padding: '0.875rem 3rem' }}>
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
