import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { Helmet } from 'react-helmet';
import { motion, AnimatePresence } from 'framer-motion';
import Navigation from '@/components/Navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Select from 'react-select';
import { Slider } from '@/components/ui/slider';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { supabase } from "../../lib/supabaseClient"
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  Check,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/components/ui/use-toast';

const selectStyles = {
  // (same as in AuthPage)
  control: (provided) => ({
    ...provided,
    backgroundColor: 'var(--secondary)',
    borderColor: 'var(--border)',
    borderRadius: '0.375rem',
    minHeight: '40px',
    color: 'var(--foreground)',
    boxShadow: 'none',
    '&:hover': { borderColor: 'var(--ring)' },
  }),
  option: (provided, state) => ({
    ...provided,
    backgroundColor: state.isSelected
      ? 'var(--forest-green)'
      : state.isFocused
        ? 'var(--accent)'
        : 'var(--card)',
    color: state.isSelected ? 'white' : 'var(--foreground)',
    ':active': { backgroundColor: 'var(--forest-green-light)' },
  }),
  singleValue: (provided) => ({
    ...provided,
    color: 'var(--foreground)',
  }),
  menu: (provided) => ({
    ...provided,
    backgroundColor: 'var(--card)',
    zIndex: 9999,
    borderRadius: '0.5rem',
    boxShadow:
      '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    border: '1px solid var(--border)',
  }),
  menuList: (provided) => ({
    ...provided,
    backgroundColor: 'var(--card)',
    padding: 0,
  }),
  menuPortal: (provided) => ({
    ...provided,
    zIndex: 9999,
  }),
  input: (provided) => ({
    ...provided,
    color: 'var(--foreground)',
  }),
};

const totalQuestions = 30; // fixed number of questions

const QuizPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [sliderInteracted, setSliderInteracted] = useState(false);

  useEffect(() => {
    const fetchQuizData = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('quiz_questions')
        .select('*')
        .order('id', { ascending: true })
        .range(0, totalQuestions - 1);
      if (error) {
      } else {
        setQuestions(data || []);
      }
      setLoading(false);
    };
    fetchQuizData();
  }, []);

  const handleAnswerChange = (questionId, value) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleNext = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setSliderInteracted(false);
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = async () => {
    setLoading(true);
    // Save answers and mark onboarding complete
    const { error: updateError } = await supabase
      .from('quiz_answers')
      .insert({ user_id: user.id, answers });
    const { error: userError } = await supabase
      .from('profiles')
      .update({ onboarding_complete: true })
      .eq('id', user.id);
    if (updateError || userError) {
      toast({
        variant: 'destructive',
        title: 'Error submitting quiz',
        description: updateError?.message || userError?.message,
      });
    } else {
      setQuizCompleted(true);
    }
    setLoading(false);
  };

  const progress = questions.length
    ? ((currentQuestionIndex + 1) / totalQuestions) * 100
    : 0;

  const renderQuestion = (question) => {
    // Fallback for missing options (e.g., question 6)
    const options = question.options || [];

    if (question.type === 'likert') {
      const max = options.length > 0 ? options.length : 10;
      const labels = options.length > 0 ? options : Array.from({ length: max }, (_, i) => `${i + 1}`);
      const value = answers[question.id] || [0];
      return (
        <div className="space-y-4">
          <Label htmlFor="slider">On a scale of 1–{max}, where do you stand?</Label>
          <Slider
            id="slider"
            min={1}
            max={max}
            step={1}
            value={[Number(value)]}
            onValueChange={(val) => {
              handleAnswerChange(question.id, val[0]);
              setSliderInteracted(true);
            }}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            {labels.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
        </div>
      );
    }

    if (question.type === 'checkbox') {
      return (
        <div className="space-y-4">
          {options.map((option) => {
            const selected = answers[question.id]?.includes(option);
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  const prev = answers[question.id] || [];
                  if (selected) {
                    handleAnswerChange(
                      question.id,
                      prev.filter((o) => o !== option)
                    );
                  } else {
                    handleAnswerChange(question.id, [...prev, option]);
                  }
                }}
                className={`w-full flex items-center p-3 border rounded-lg ${
                  selected
                    ? 'bg-[#eaf8e9] border-forest-green text-foreground'
                    : 'bg-card border-border text-foreground'
                }`}
              >
                <div className="flex-1 text-left">{option}</div>
                {selected && (
                  <Check className="ml-2 w-4 h-4 text-forest-green" />
                )}
              </button>
            );
          })}
        </div>
      );
    }

    if (question.type === 'radio') {
      return (
        <div className="space-y-4">
          {options.map((option) => {
            const selected = answers[question.id] === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => handleAnswerChange(question.id, option)}
                className={`w-full flex items-center p-3 border rounded-lg ${
                  selected
                    ? 'bg-[#eaf8e9] border-forest-green text-foreground'
                    : 'bg-card border-border text-foreground'
                }`}
              >
                <div className="flex-1 text-left">{option}</div>
                {selected && (
                  <Check className="ml-2 w-4 h-4 text-forest-green" />
                )}
              </button>
            );
          })}
        </div>
      );
    }

    return null;
  };

  if (loading) {
    return (
      <div className="pt-20 min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin w-8 h-8 text-forest-green" />
      </div>
    );
  }

  if (quizCompleted) {
    return (
      <div className="pt-20 min-h-screen flex flex-col items-center justify-center text-center space-y-6">
        <Check className="w-16 h-16 text-forest-green" />
        <h1 className="text-3xl font-bold text-foreground">
          Thank you! Your results will be emailed to you shortly.
        </h1>
        <Button
          className="forest-green hover:bg-forest-green-light text-white"
          onClick={() => navigate('/profile')}
        >
          Complete Your Profile
        </Button>
      </div>
    );
  }

  const current = questions[currentQuestionIndex];

  return (
    <>
      <Helmet>
        <title>Rootd - Matching Quiz</title>
      </Helmet>
      <div className="pt-20 max-w-3xl mx-auto px-4 space-y-8">
        <div className="flex items-center justify-between">
          <p className="text-muted-foreground">
            Question {currentQuestionIndex + 1} of {totalQuestions}
          </p>
          <div className="w-2/3">
            <div className="relative w-full bg-muted h-2 rounded-full overflow-hidden">
              <div
                className="absolute inset-0 bg-forest-green h-full transition-all"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-xl shadow p-6 space-y-4 border border-border">
          <h2 className="text-lg font-semibold text-foreground">
            {current?.question || ''}
          </h2>
          {renderQuestion(current || { type: '', options: [] })}
        </div>

        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={() => {
              if (currentQuestionIndex > 0) {
                setCurrentQuestionIndex((prev) => prev - 1);
                setSliderInteracted(false);
              }
            }}
            disabled={currentQuestionIndex === 0}
          >
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
          <Button
            className="forest-green hover:bg-forest-green-light text-white"
            onClick={handleNext}
            disabled={
              current?.type === 'likert' && !sliderInteracted
            }
          >
            {currentQuestionIndex === totalQuestions - 1
              ? 'Finish'
              : 'Next'}
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </>
  );
};

export default QuizPage;
