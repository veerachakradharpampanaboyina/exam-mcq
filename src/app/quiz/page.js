'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function QuizContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const examNameFromParams = searchParams.get('examName');

  const [step, setStep] = useState(1); // 1 = Details, 2 = Quiz
  const [studentDetails, setStudentDetails] = useState({
    name: '',
    rollNumber: '',
    class: '',
    section: '',
    medium: 'English',
    examName: examNameFromParams || 'Default Exam'
  });

  const [questions, setQuestions] = useState([]);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setStudentDetails(prev => ({ ...prev, [name]: value }));
  };

  const handleDetailsSubmit = (e) => {
    e.preventDefault();
    if (!studentDetails.name || !studentDetails.rollNumber || !studentDetails.class || !studentDetails.section) {
      setError('Please fill in all student details.');
      return;
    }
    setError('');
    loadQuestions();
  };

  const loadQuestions = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/questions?examName=${encodeURIComponent(studentDetails.examName)}`);
      if (!res.ok) throw new Error('Failed to load questions');
      const data = await res.json();
      setQuestions(data);
      setStep(2);
    } catch (err) {
      setError('Failed to load questions. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleOptionSelect = (qIndex, answer) => {
    setSelectedAnswers(prev => ({ ...prev, [qIndex]: answer }));
  };

  const handleQuizSubmit = async () => {
    if (Object.keys(selectedAnswers).length < questions.length) {
      setError('Please answer all questions before submitting.');
      return;
    }
    
    setSubmitting(true);
    setError('');

    try {
      // Map selectedAnswers dictionary to an array based on question index
      const answersArray = questions.map((_, index) => selectedAnswers[index]);

      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentDetails, answers: answersArray })
      });
      
      const data = await res.json();
      if (data.success) {
        localStorage.setItem('quizResult', JSON.stringify(data.result));
        router.push('/result');
      } else {
        throw new Error(data.error || 'Failed to submit quiz');
      }
    } catch (err) {
      setError(err.message || 'Error submitting test. Please try again.');
      setSubmitting(false);
    }
  };

  if (step === 1) {
    return (
      <div className="container">
        <div className="card">
          <h1>Student Details</h1>
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: '2rem' }}>
            Enter your information to begin the <strong>{studentDetails.examName}</strong>
          </p>
          
          <form onSubmit={handleDetailsSubmit}>
            <div className="input-group">
              <label>Full Name</label>
              <input 
                type="text" name="name" placeholder="John Doe" 
                required value={studentDetails.name} onChange={handleInputChange} 
              />
            </div>
            
            <div className="input-group">
              <label>Roll Number</label>
              <input 
                type="text" name="rollNumber" placeholder="12345" 
                required value={studentDetails.rollNumber} onChange={handleInputChange} 
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="input-group">
                <label>Class</label>
                <input 
                  type="text" name="class" placeholder="10" 
                  required value={studentDetails.class} onChange={handleInputChange} 
                />
              </div>
              <div className="input-group">
                <label>Section</label>
                <input 
                  type="text" name="section" placeholder="A" 
                  required value={studentDetails.section} onChange={handleInputChange} 
                />
              </div>
            </div>

            <div className="input-group">
              <label>Medium</label>
              <select name="medium" value={studentDetails.medium} onChange={handleInputChange}>
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Telugu">Telugu</option>
              </select>
            </div>

            {error && <div className="message error">{error}</div>}

            <button type="submit" disabled={loading} className="btn">
              {loading ? 'Preparing Quiz...' : 'Start Quiz'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: '900px' }}>
      <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <h1 style={{ fontSize: '2rem' }}>{studentDetails.examName}</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Student: <strong>{studentDetails.name}</strong> • Roll No: <strong>{studentDetails.rollNumber}</strong>
        </p>
      </div>

      <div className="quiz-container">
        {questions.length === 0 ? (
          <div className="card" style={{ textAlign: 'center' }}>
            <p>No questions found in this exam.</p>
            <button className="btn" style={{ marginTop: '1rem' }} onClick={() => setStep(1)}>Go Back</button>
          </div>
        ) : (
          questions.map((q, index) => (
            <div key={index} className="question-block">
              <div className="question-text">
                <span style={{ color: 'var(--primary)', marginRight: '0.5rem' }}>Q{index + 1}:</span>
                {q.question}
              </div>
              
              {q.imageUrl && (
                <div style={{ margin: '1rem 0', borderRadius: '12px', overflow: 'hidden', textAlign: 'center' }}>
                  <img 
                    src={q.imageUrl} 
                    alt={`Question ${index + 1}`} 
                    style={{ maxWidth: '100%', maxHeight: '300px', objectFit: 'contain', border: '1px solid var(--border-color)' }} 
                  />
                </div>
              )}
              
              <div className="options-grid">
                {q.options.map((opt, optIndex) => {
                  const label = ['A', 'B', 'C', 'D'][optIndex];
                  const isSelected = selectedAnswers[index] === label;
                  return (
                    <div 
                      key={optIndex} 
                      className={`option-card ${isSelected ? 'selected' : ''}`}
                      onClick={() => handleOptionSelect(index, label)}
                    >
                      <span className="option-label">{label}</span>
                      <span className="option-text">{opt}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}

        {questions.length > 0 && (
          <div className="card glass-effect" style={{ marginTop: '2rem', textAlign: 'center' }}>
            {error && <div className="message error" style={{ marginBottom: '1.5rem' }}>{error}</div>}
            <p style={{ marginBottom: '1.5rem', color: 'var(--text-muted)' }}>
              Completed: <strong>{Object.keys(selectedAnswers).length}</strong> / {questions.length} questions
            </p>
            <button 
              className="btn" 
              onClick={handleQuizSubmit} 
              disabled={submitting}
              style={{ padding: '1rem 3rem', width: 'auto' }}
            >
              {submitting ? 'Submitting Result...' : 'Submit Exam'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Quiz() {
  return (
    <Suspense fallback={<div className="container"><div className="card"><h1>Loading...</h1></div></div>}>
      <QuizContent />
    </Suspense>
  );
}

