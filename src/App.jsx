import React, { useState, useEffect } from 'react';
import { 
 CheckCircle2, XCircle, ChevronRight, Lightbulb, BookOpen, 
 Sparkles, Loader2, MessageSquareText, AlertCircle, RefreshCw, FileText, Brain
} from 'lucide-react';

const apiKey = ""; // Runtime provides the key

// PDF에서 추출한 문제 데이터 (원본 내용 100% 유지)
const QUESTIONS = [
 {
 id: 1,
 category: "약수와 배수",
 question: "1. 약수와 배수의 의미를 알고 있나요?",
 keywords: ["나누어떨어지게", "1배", "2배", "3배"],
 answer: "자연수 a, b에 대하여 b=a×c인 자연수 c가 존재할 때, a를 b의 약수라고 하고, b를 a의 배수라고 한다. (약수: 어떤 수를 나누어떨어지게 하는 수, 배수: 어떤 수를 1배, 2배, 3배,... 한 수)",
 description: "약수는 나누어떨어지게 하는 수, 배수는 배(곱)한 수라는 개념이 중요합니다."
 },
 {
 id: 2,
 category: "약수와 배수",
 question: "3. 약수와 배수의 관계를 알고 있나요?",
 keywords: ["곱", "약수", "배수", "역관계"],
 answer: "어떤 수를 두 수의 곱으로 나타낼 수 있으면 어떤 수는 두 수의 배수이고, 두 수는 어떤 수의 약수이다. 약수와 배수는 곱셈과 나눗셈처럼 서로 역관계이다.",
 description: "하나의 곱셈식을 통해 약수와 배수 두 가지 개념을 모두 도출할 수 있어야 합니다."
 },
 {
 id: 3,
 category: "수의 범위",
 question: "1. 이상과 이하, 초과와 미만의 의미를 알고 있나요?",
 keywords: ["같거나 크다", "같거나 작다", "크다", "작다", "포함", "미포함"],
 answer: "이상: ~보다 같거나 크다, 이하: ~보다 같거나 작다, 초과: ~보다 크다, 미만: ~보다 작다 (이상과 이하는 경계값 포함, 수직선에서 경곗값이 안이 채워진 동그라미 / 초과와 미만은 경계값 미포함, 수직선에서 경계값이 안이 비어 있는 동그라미)",
 description: "경곗값 포함 여부와 수직선 표시 방법(채워진 동그라미, 빈 동그라미)의 차이를 기억하세요."
 },
 {
 id: 4,
 category: "수의 범위",
 question: "2. 올림, 버림, 반올림의 의미를 알고 있나요?",
 keywords: ["올려서", "버려서", "5", "올리기"],
 answer: "올림: 구하려는 자리의 아래 수를 올려서 나타내기 / 버림: 구하려는 자리의 아래 수를 버려서 나타내기 / 반올림: 구하려는 자리 바로 아랫자리의 숫자가 0, 1, 2, 3, 4이면 버리고 5, 6, 7, 8, 9이면 올리기",
 description: "구하려는 자리의 '아래 수'를 어떻게 처리하는지가 핵심입니다."
 }
];

// 마크다운 및 텍스트 포맷팅을 위한 커스텀 렌더러 컴포넌트
const FormattedText = ({ text }) => {
 if (!text) return null;
 
 // 1차적으로 깨지는 수식 기호들을 일반 기호로 변환
 let processed = text
 .replace(/\\times/g, '×')
 .replace(/\\div/g, '÷')
 .replace(/\\cdot/g, '·')
 .replace(/\$/g, '');
 
 return (
 <div className="space-y-1 w-full">
 {processed.split('\n').map((line, i) => {
 const isQuote = line.trim().startsWith('>');
 const cleanLine = isQuote ? line.replace(/^>\s*/, '') : line;
 
 const isHeader = cleanLine.startsWith('### ');
 const finalLine = isHeader ? cleanLine.replace(/^###\s*/, '') : cleanLine;
 
 // **강조 텍스트** 처리
 const parts = finalLine.split(/(\*\*.*?\*\*)/g);
 const lineContent = parts.map((part, j) => {
 if (part.startsWith('**') && part.endsWith('**')) {
 return <strong key={j} className="font-black">{part.slice(2, -2)}</strong>;
 }
 return part;
 });
 
 if (isHeader) return <h3 key={i} className="text-[1.1em] font-black mt-3 mb-1">{lineContent}</h3>;
 if (isQuote) return <blockquote key={i} className="pl-3 border-l-4 border-current opacity-70 my-1 py-1">{lineContent}</blockquote>;
 if (line.trim() === '') return <div key={i} className="h-2"></div>;
 return <div key={i}>{lineContent}</div>;
 })}
 </div>
 );
};

const App = () => {
 // 퀴즈 진행 상태
 const [currentIndex, setCurrentIndex] = useState(0);
 const [userInput, setUserInput] = useState('');
 const [feedback, setFeedback] = useState(null);
 const [showAnswer, setShowAnswer] = useState(false);
 const [isConfused, setIsConfused] = useState(false);
 
 // AI 연동 상태
 const [isAiLoading, setIsAiLoading] = useState(false);
 const [aiAnalysis, setAiAnalysis] = useState("");
 const [aiExtraQuestion, setAiExtraQuestion] = useState("");
 const [extraAnswer, setExtraAnswer] = useState("");
 const [extraFeedback, setExtraFeedback] = useState("");
 const [isExtraGrading, setIsExtraGrading] = useState(false);
 const [aiSummary, setAiSummary] = useState("");
 
 // 결과 및 복습 상태
 const [history, setHistory] = useState([]);
 const [quizFinished, setQuizFinished] = useState(false);
 const [finalAiSummary, setFinalAiSummary] = useState("");
 const [activeReviewId, setActiveReviewId] = useState(null);
 const [reviewData, setReviewData] = useState({}); 

 const currentQ = QUESTIONS[currentIndex];

 // Exponential backoff API Helper
 const fetchWithRetry = async (url, options, retries = 5, backoff = 1000) => {
 try {
 const response = await fetch(url, options);
 if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
 return await response.json();
 } catch (err) {
 if (retries > 0) {
 await new Promise(resolve => setTimeout(resolve, backoff));
 return fetchWithRetry(url, options, retries - 1, backoff * 2);
 }
 throw err;
 }
 };

 const callGemini = async (prompt, systemPrompt = "") => {
 const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
 const payload = {
 contents: [{ parts: [{ text: prompt }] }],
 systemInstruction: { parts: [{ text: systemPrompt }] }
 };
 const result = await fetchWithRetry(url, {
 method: 'POST',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify(payload)
 });
 return result.candidates?.[0]?.content?.parts?.[0]?.text || "답변을 가져오지 못했습니다.";
 };

 // 1. 일반 채점 (키워드 기반)
 const handleCheck = () => {
 const matched = currentQ.keywords.filter(kw => userInput.includes(kw));
 const ratio = matched.length / currentQ.keywords.length;
 let status = ratio === 1 ? 'correct' : ratio >= 0.4 ? 'partial' : 'wrong';
 setFeedback({ status, matched });
 setShowAnswer(true);
 };

 // 2. AI 상세 채점
 const handleAiFeedback = async () => {
 if (!userInput.trim()) return;
 setIsAiLoading(true);
 try {
 const systemPrompt = "당신은 초등 임용고시 수학 교육학 전문가입니다. 사용자의 답변이 정답 예시 및 키워드와 얼마나 일치하는지 분석하고, 부족한 부분이나 오개념이 있다면 친절하게 설명해주세요. 판정은 [정답], [부분 점수], [오답] 중 하나로 시작하세요. 수식은 LaTeX 코드가 아닌 일반 텍스트 기호(×, ÷, = 등)로 작성하세요.";
 const prompt = `질문: ${currentQ.question}\n모범 답안: ${currentQ.answer}\n키워드: ${currentQ.keywords.join(", ")}\n\n사용자 답변: ${userInput}`;
 const analysis = await callGemini(prompt, systemPrompt);
 setAiAnalysis(analysis);
 
 const matched = currentQ.keywords.filter(kw => userInput.includes(kw));
 setFeedback({ 
 status: analysis.includes('[정답]') ? 'correct' : analysis.includes('[부분 점수]') ? 'partial' : 'wrong', 
 matched 
 });
 setShowAnswer(true);
 } catch (error) {
 setAiAnalysis("AI 분석 중 오류가 발생했습니다. 다시 시도해주세요.");
 } finally {
 setIsAiLoading(false);
 }
 };

 // 3. AI 심화 질문 (퀴즈 진행 중)
 const generateAiExtraQuestion = async () => {
 setIsAiLoading(true);
 try {
 const systemPrompt = `당신은 초등 임용고시 출제위원입니다. 현재 학습 중인 개념과 관련하여 사용자의 이해도를 높일 수 있는 실전 서술형 문제 1개를 출제해주세요.
[출제 조건]
1. 실제 초등 임용고시 스타일처럼 **교사와 학생의 대화(수업 장면) 또는 실제 수학적 사례를 담은 <보기>** 형태의 지문을 반드시 포함하세요.
2. 지문 아래에 구체적인 하위 문항(예: 1. ~하시오. 2. ~하시오.) 또는 작성 조건을 제시하세요.
3. 수험생이 직접 풀어야 하므로 **정답, 출제의도, 해설은 지금 단계에서 절대 포함하지 마세요.** 오직 문제만 출력하세요.
4. 수식은 LaTeX 코드가 아닌 일반 텍스트 기호(×, ÷, = 등)로 작성하세요.`;
 const prompt = `현재 학습 주제: ${currentQ.category}\n관련 개념: ${currentQ.question}\n\n위 개념을 활용하여 실제 임용고시 스타일의 실전/심화 문제를 하나 출제해주세요.`;
 const question = await callGemini(prompt, systemPrompt);
 setAiExtraQuestion(question);
 } catch (error) {
 setAiExtraQuestion("질문을 생성하지 못했습니다.");
 } finally {
 setIsAiLoading(false);
 }
 };

 // 심화 질문 채점 로직
 const gradeExtraQuestion = async () => {
 if (!extraAnswer.trim()) return;
 setIsExtraGrading(true);
 try {
 const systemPrompt = "당신은 임용고시 수험생의 답안을 채점하는 멘토입니다. 심화 문제에 대한 수험생의 답변을 평가하고, 출제의도와 해설을 함께 제공해주세요.\n\n반드시 다음 구조로 작성해주세요:\n1. 판정: [정답], [부분 점수], [오답] 중 하나로 시작\n2. 피드백: 수험생 답안에 대한 구체적인 분석 및 조언\n3. 출제의도: 이 문제에서 묻고자 했던 핵심\n4. 모범 답안 및 해설: 완벽한 정답과 이유\n\n수식은 LaTeX 코드가 아닌 일반 텍스트 기호(×, ÷, = 등)로 작성하세요.";
 const prompt = `원본 학습 개념: ${currentQ.question}\n모범 답안: ${currentQ.answer}\n\n출제된 심화 문제: ${aiExtraQuestion}\n\n수험생의 심화 문제 답변: ${extraAnswer}\n\n위 수험생의 답변을 평가하고 출제의도와 해설을 제공해주세요.`;
 const fb = await callGemini(prompt, systemPrompt);
 setExtraFeedback(fb);
 } catch (error) {
 setExtraFeedback("심화 문제 채점 중 오류가 발생했습니다.");
 } finally {
 setIsExtraGrading(false);
 }
 };

 // 4. AI 테마 요약 (퀴즈 진행 중)
 const generateAiSummary = async () => {
 setIsAiLoading(true);
 try {
 const systemPrompt = "당신은 임용고시 수험생의 멘토입니다. 특정 카테고리의 핵심 내용을 3줄 이내의 불렛 포인트로 명확하게 요약해주세요.";
 const prompt = `카테고리: ${currentQ.category}\n관련 질문들: ${QUESTIONS.filter(q => q.category === currentQ.category).map(q => q.question).join(", ")}`;
 const summary = await callGemini(prompt, systemPrompt);
 setAiSummary(summary);
 } catch (error) {
 setAiSummary("요약 생성 실패");
 } finally {
 setIsAiLoading(false);
 }
 };

 // 다음 문제로 넘어가거나 결과 보기
 const handleNext = () => {
 const currentResult = {
 id: currentQ.id,
 category: currentQ.category,
 question: currentQ.question,
 originalAnswer: currentQ.answer,
 userAnswer: userInput,
 status: feedback?.status || 'wrong',
 isConfused: isConfused
 };
 
 setHistory([...history, currentResult]);

 if (currentIndex < QUESTIONS.length - 1) {
 setCurrentIndex(currentIndex + 1);
 setUserInput('');
 setFeedback(null);
 setShowAnswer(false);
 setIsConfused(false);
 setAiAnalysis("");
 setAiExtraQuestion("");
 setExtraAnswer("");
 setExtraFeedback("");
 setAiSummary("");
 } else {
 setQuizFinished(true);
 }
 };

 // 5. 오답 개념 최종 요약 (결과 화면)
 const generateFinalSummary = async () => {
 const missed = history.filter(h => h.status !== 'correct' || h.isConfused);
 if (missed.length === 0) {
 setFinalAiSummary("틀리거나 헷갈린 문제가 없습니다. 완벽합니다!");
 return;
 }
 
 setIsAiLoading(true);
 try {
 const systemPrompt = "당신은 임용고시 멘토입니다. 수험생이 틀렸거나 헷갈려한 수학 개념들을 모아서, 다시 복습할 수 있도록 핵심 포인트만 5줄 이내로 명확하게 요약 정리해주세요.";
 const prompt = `수험생이 어려워한 개념들:\n${missed.map(m => `- ${m.question}`).join("\n")}`;
 const summary = await callGemini(prompt, systemPrompt);
 setFinalAiSummary(summary);
 } catch (error) {
 setFinalAiSummary("요약을 생성하지 못했습니다.");
 } finally {
 setIsAiLoading(false);
 }
 };

 // 6. 특정 문제 변형 복습 (결과 화면)
 const startReviewQuestion = async (historyItem) => {
 setActiveReviewId(historyItem.id);
 setReviewData(prev => ({ ...prev, [historyItem.id]: { ...prev[historyItem.id], loading: true }}));
 
 try {
 const systemPrompt = `당신은 임용고시 출제위원입니다. 수험생이 틀린 개념을 확실히 이해했는지 점검할 수 있는 새로운 변형 실전 서술형 문제 1개를 출제해주세요.
[출제 조건]
1. 실제 초등 임용고시 스타일처럼 **교사와 학생의 대화(수업 장면) 또는 실제 사례를 담은 <보기>** 형태의 지문을 반드시 포함하세요.
2. 지문 아래에 구체적인 하위 문항 또는 작성 조건을 제시하세요.
3. 다른 인사말 없이 오직 문제만 출력하세요. 정답이나 해설은 포함하지 마세요.
4. 수식은 LaTeX 코드가 아닌 일반 텍스트 기호(×, ÷, = 등)로 작성하세요.`;
 const prompt = `오답 원래 문제: ${historyItem.question}\n원래 모범 답안: ${historyItem.originalAnswer}\n\n위 개념을 활용하여, 실제 임용고시 스타일로 변형된 복습 문제를 하나 만들어주세요.`;
 const generatedQ = await callGemini(prompt, systemPrompt);
 
 setReviewData(prev => ({ 
 ...prev, 
 [historyItem.id]: { 
 ...prev[historyItem.id], 
 question: generatedQ, 
 loading: false, 
 answer: '', 
 feedback: null 
 }
 }));
 } catch (error) {
 setReviewData(prev => ({ ...prev, [historyItem.id]: { ...prev[historyItem.id], loading: false, error: "문제 생성 실패" }}));
 }
 };

 // 7. 특정 문제 변형 복습 채점 (결과 화면)
 const gradeReviewQuestion = async (historyItem) => {
 const currentReview = reviewData[historyItem.id];
 if (!currentReview?.answer?.trim()) return;

 setReviewData(prev => ({ ...prev, [historyItem.id]: { ...prev[historyItem.id], loadingFeedback: true }}));
 
 try {
 const systemPrompt = "당신은 수험생의 변형 문제 답안을 채점하는 교사입니다. [정답], [부분 점수], [오답] 중 하나로 시작하여 평가하고 이유를 설명해주세요.";
 const prompt = `원래 개념(모범답안): ${historyItem.originalAnswer}\n\n변형 문제: ${currentReview.question}\n\n수험생 답안: ${currentReview.answer}\n\n평가해주세요.`;
 const fb = await callGemini(prompt, systemPrompt);
 
 setReviewData(prev => ({ 
 ...prev, 
 [historyItem.id]: { ...prev[historyItem.id], loadingFeedback: false, feedback: fb }
 }));
 } catch (error) {
 setReviewData(prev => ({ ...prev, [historyItem.id]: { ...prev[historyItem.id], loadingFeedback: false, feedback: "채점 실패" }}));
 }
 };

 const progress = ((currentIndex + 1) / QUESTIONS.length) * 100;

 // --- 화면 렌더링: 결과 & 복습 모드 ---
 if (quizFinished) {
 const missedItems = history.filter(h => h.status !== 'correct' || h.isConfused);
 
 return (
 <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans text-slate-900">
 <div className="max-w-3xl mx-auto space-y-6">
 <header className="text-center py-8">
 <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
 <CheckCircle2 className="w-8 h-8 text-blue-600" />
 </div>
 <h1 className="text-3xl font-black text-slate-800">학습이 완료되었습니다!</h1>
 <p className="text-slate-500 mt-2">수고하셨습니다. 결과 분석 및 오답 노트를 확인하세요.</p>
 </header>

 <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
 <div className="flex items-center justify-between mb-6">
 <h2 className="text-xl font-bold flex items-center gap-2">
 <FileText className="w-6 h-6 text-slate-600" /> 전체 학습 결과
 </h2>
 <button 
 onClick={generateFinalSummary}
 disabled={isAiLoading || missedItems.length === 0}
 className="px-4 py-2 bg-blue-50 text-blue-700 font-bold rounded-xl flex items-center gap-2 hover:bg-blue-100 transition-colors disabled:opacity-50"
 >
 {isAiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
 [요약하기] 틀린 개념 총정리
 </button>
 </div>

 {finalAiSummary && (
 <div className="mb-8 p-5 bg-blue-600 text-white rounded-2xl shadow-lg animate-in fade-in zoom-in duration-300">
 <h3 className="text-sm font-bold mb-2 flex items-center gap-2">
 <Brain className="w-4 h-4" /> AI 맞춤형 핵심 요약
 </h3>
 <div className="text-sm opacity-90 leading-relaxed">
 <FormattedText text={finalAiSummary} />
 </div>
 </div>
 )}

 <div className="space-y-4">
 {history.map((item, idx) => (
 <div key={item.id} className="border border-slate-100 rounded-2xl overflow-hidden bg-slate-50">
 <div className="p-4 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4">
 <div className="flex-1">
 <div className="flex items-center gap-2 mb-1">
 <span className="text-[10px] font-black px-2 py-0.5 bg-slate-100 text-slate-500 rounded-full">
 Q{idx + 1}. {item.category}
 </span>
 {item.status === 'correct' && !item.isConfused && <span className="text-[10px] font-bold px-2 py-0.5 bg-green-100 text-green-700 rounded-full">정답</span>}
 {item.status === 'partial' && <span className="text-[10px] font-bold px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full">부분 점수</span>}
 {item.status === 'wrong' && <span className="text-[10px] font-bold px-2 py-0.5 bg-red-100 text-red-700 rounded-full">오답</span>}
 {item.isConfused && <span className="text-[10px] font-bold px-2 py-0.5 bg-orange-100 text-orange-700 rounded-full flex items-center gap-1"><AlertCircle className="w-3 h-3"/> 헷갈림</span>}
 </div>
 <p className="font-bold text-slate-800 text-sm">{item.question}</p>
 </div>
 
 {(item.status !== 'correct' || item.isConfused) && (
 <button 
 onClick={() => startReviewQuestion(item)}
 className="px-4 py-2 bg-indigo-50 text-indigo-700 text-sm font-bold rounded-xl hover:bg-indigo-100 transition-colors flex items-center gap-2 justify-center whitespace-nowrap"
 >
 <RefreshCw className="w-4 h-4" /> [복습하기]
 </button>
 )}
 </div>

 {/* AI 복습 패널 */}
 {activeReviewId === item.id && (
 <div className="p-4 border-t border-indigo-100 bg-indigo-50/50 animate-in slide-in-from-top-2">
 {reviewData[item.id]?.loading ? (
 <div className="flex items-center gap-2 text-indigo-600 text-sm font-bold justify-center py-4">
 <Loader2 className="w-5 h-5 animate-spin" /> AI가 변형 문제를 출제하고 있습니다...
 </div>
 ) : reviewData[item.id]?.question ? (
 <div className="space-y-4">
 <div className="flex gap-2 text-indigo-900 bg-white p-4 rounded-xl border border-indigo-100 shadow-sm">
 <Sparkles className="w-5 h-5 shrink-0 text-indigo-500 mt-0.5" />
 <div className="font-bold text-sm leading-relaxed w-full">
 <FormattedText text={reviewData[item.id].question} />
 </div>
 </div>
 
 <textarea
 className="w-full p-4 text-sm border-2 border-indigo-100 rounded-xl focus:border-indigo-400 outline-none resize-none bg-white"
 rows="3"
 placeholder="변형 문제의 답을 적어보세요..."
 value={reviewData[item.id].answer}
 onChange={(e) => setReviewData(prev => ({
 ...prev, [item.id]: { ...prev[item.id], answer: e.target.value }
 }))}
 />
 
 {!reviewData[item.id].feedback ? (
 <button
 onClick={() => gradeReviewQuestion(item)}
 disabled={reviewData[item.id].loadingFeedback || !reviewData[item.id].answer.trim()}
 className="w-full py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 flex justify-center items-center gap-2"
 >
 {reviewData[item.id].loadingFeedback ? <Loader2 className="w-4 h-4 animate-spin" /> : "AI 변형문제 채점받기"}
 </button>
 ) : (
 <div className="p-4 bg-white rounded-xl border border-indigo-200 text-sm leading-relaxed shadow-sm">
 <p className="font-black text-indigo-800 mb-2 flex items-center gap-2">
 <Lightbulb className="w-4 h-4" /> 💡 채점 결과
 </p>
 <FormattedText text={reviewData[item.id].feedback} />
 </div>
 )}
 </div>
 ) : null}
 </div>
 )}
 </div>
 ))}
 </div>
 
 <div className="mt-8 text-center">
 <button 
 onClick={() => window.location.reload()} 
 className="px-6 py-3 bg-slate-800 text-white font-bold rounded-2xl hover:bg-slate-900 transition-colors"
 >
 처음부터 다시 학습하기
 </button>
 </div>
 </div>
 </div>
 </div>
 );
 }

 // --- 화면 렌더링: 퀴즈 진행 모드 ---
 return (
 <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans text-slate-900">
 <div className="max-w-2xl mx-auto">
 <header className="mb-8 flex flex-col items-center">
 <div className="flex items-center gap-2 mb-2">
 <BookOpen className="w-8 h-8 text-blue-600" />
 <h1 className="text-2xl font-black text-slate-800 tracking-tight">임고트립 MATH AI</h1>
 </div>
 <p className="text-slate-500 text-sm">Gemini AI가 제공하는 스마트 피드백 & 복습 시스템</p>
 
 <button 
 onClick={generateAiSummary}
 className="mt-4 flex items-center gap-2 px-4 py-1.5 bg-white border border-blue-200 text-blue-600 rounded-full text-xs font-bold hover:bg-blue-50 transition-colors shadow-sm"
 >
 <Sparkles className="w-3 h-3" /> ✨ 카테고 요약 보기
 </button>
 </header>

 {aiSummary && (
 <div className="mb-6 p-4 bg-blue-600 text-white rounded-2xl shadow-lg animate-in fade-in zoom-in duration-300">
 <h3 className="text-sm font-bold mb-2 flex items-center gap-2">
 <Brain className="w-4 h-4" /> [{currentQ.category}] 핵심 정리
 </h3>
 <div className="text-sm opacity-90 leading-relaxed">
 <FormattedText text={aiSummary} />
 </div>
 </div>
 )}

 <div className="mb-6">
 <div className="flex justify-between text-[10px] font-bold mb-1.5 text-slate-400 uppercase tracking-widest">
 <span>Progress {currentIndex + 1}/{QUESTIONS.length}</span>
 <span>{Math.round(progress)}%</span>
 </div>
 <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
 <div className="h-full bg-blue-500 transition-all duration-500 ease-out" style={{ width: `${progress}%` }}></div>
 </div>
 </div>

 <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden transition-all duration-300 relative">
 <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
 <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
 {currentQ.category}
 </span>
 <label className="flex items-center gap-2 cursor-pointer group">
 <input 
 type="checkbox" 
 checked={isConfused}
 onChange={(e) => setIsConfused(e.target.checked)}
 className="w-4 h-4 text-orange-500 rounded border-slate-300 focus:ring-orange-500"
 />
 <span className={`text-xs font-bold transition-colors ${isConfused ? 'text-orange-600' : 'text-slate-400 group-hover:text-slate-600'}`}>
 헷갈려요 (복습 체크)
 </span>
 </label>
 </div>
 
 <div className="p-8">
 <h2 className="text-xl font-bold mb-8 leading-tight text-slate-800">
 {currentQ.question}
 </h2>

 {!showAnswer ? (
 <div className="space-y-4">
 <textarea
 className="w-full h-44 p-5 border-2 border-slate-100 bg-slate-50 rounded-2xl focus:border-blue-500 focus:bg-white transition-all outline-none resize-none text-slate-700"
 placeholder="답변을 서술해 보세요..."
 value={userInput}
 onChange={(e) => setUserInput(e.target.value)}
 />
 <div className="grid grid-cols-2 gap-3">
 <button
 onClick={handleCheck}
 disabled={!userInput.trim() || isAiLoading}
 className="py-4 bg-slate-100 text-slate-600 font-bold rounded-2xl hover:bg-slate-200 transition-all disabled:opacity-50"
 >
 일반 채점 (키워드)
 </button>
 <button
 onClick={handleAiFeedback}
 disabled={!userInput.trim() || isAiLoading}
 className="py-4 bg-blue-600 text-white font-bold rounded-2xl hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
 >
 {isAiLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
 ✨ AI 상세 채점
 </button>
 </div>
 </div>
 ) : (
 <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
 <div className={`p-5 rounded-2xl border-2 ${
 feedback.status === 'correct' ? 'bg-green-50 border-green-100 text-green-800' :
 feedback.status === 'partial' ? 'bg-yellow-50 border-yellow-100 text-yellow-800' :
 'bg-red-50 border-red-100 text-red-800'
 }`}>
 <div className="flex items-center gap-3 mb-3">
 {feedback.status === 'correct' ? <CheckCircle2 className="w-6 h-6" /> : 
 feedback.status === 'partial' ? <Lightbulb className="w-6 h-6" /> : 
 <XCircle className="w-6 h-6" />}
 <span className="font-black text-lg">
 {feedback.status === 'correct' ? '정답입니다!' : 
 feedback.status === 'partial' ? '부분 점수입니다.' : 
 '더 보충이 필요해요.'}
 </span>
 </div>
 
 {aiAnalysis && (
 <div className="mt-4 p-4 bg-white/60 rounded-xl text-sm leading-relaxed border border-white/50">
 <p className="font-bold mb-2 flex items-center gap-2 text-blue-700">
 <MessageSquareText className="w-4 h-4" /> AI 피드백
 </p>
 <FormattedText text={aiAnalysis} />
 </div>
 )}
 </div>

 <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
 <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Model Answer</h4>
 <p className="font-bold text-slate-700 mb-4 leading-relaxed">{currentQ.answer}</p>
 <p className="text-xs text-slate-500 italic bg-white p-3 rounded-lg border border-slate-100">
 💡 {currentQ.description}
 </p>
 </div>

 {/* AI 심화 질문 영역 */}
 {aiExtraQuestion ? (
 <div className="p-5 bg-purple-50 border border-purple-100 rounded-2xl animate-in zoom-in duration-300">
 <h4 className="text-xs font-black text-purple-600 mb-2 flex items-center gap-2">
 <Sparkles className="w-3 h-3" /> ✨ AI 심화 꼬리 질문
 </h4>
 <div className="text-sm text-purple-900 font-medium leading-relaxed mb-4">
 <FormattedText text={aiExtraQuestion} />
 </div>
 
 <div className="space-y-3">
 <textarea
 className="w-full p-3 text-sm border border-purple-200 rounded-xl focus:border-purple-400 outline-none resize-none bg-white"
 rows="3"
 placeholder="심화 문제에 대한 답안을 서술해보세요..."
 value={extraAnswer}
 onChange={(e) => setExtraAnswer(e.target.value)}
 disabled={!!extraFeedback}
 />
 
 {!extraFeedback ? (
 <button
 onClick={gradeExtraQuestion}
 disabled={!extraAnswer.trim() || isExtraGrading}
 className="w-full py-2.5 bg-purple-600 text-white font-bold text-sm rounded-xl hover:bg-purple-700 transition-colors disabled:opacity-50 flex justify-center items-center gap-2"
 >
 {isExtraGrading ? <Loader2 className="w-4 h-4 animate-spin" /> : "답안 제출 및 AI 채점받기"}
 </button>
 ) : (
 <div className="p-4 bg-white rounded-xl border border-purple-200 text-sm leading-relaxed shadow-sm">
 <p className="font-black text-purple-800 mb-2 flex items-center gap-2">
 <MessageSquareText className="w-4 h-4" /> 심화 문제 채점 결과
 </p>
 <FormattedText text={extraFeedback} />
 </div>
 )}
 </div>
 </div>
 ) : (
 <button
 onClick={generateAiExtraQuestion}
 disabled={isAiLoading}
 className="w-full py-3 border-2 border-dashed border-purple-200 text-purple-600 rounded-2xl text-sm font-bold hover:bg-purple-50 transition-all flex items-center justify-center gap-2"
 >
 {isAiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
 ✨ 관련된 심화 질문 하나 더 받기
 </button>
 )}

 <div className="flex justify-end pt-4">
 <button onClick={handleNext} className="w-full py-4 bg-slate-800 text-white font-bold rounded-2xl hover:bg-slate-900 shadow-lg shadow-slate-200 transition-all flex items-center justify-center gap-2">
 {currentIndex < QUESTIONS.length - 1 ? "다음 문제" : "결과 확인 및 복습하기"} <ChevronRight className="w-5 h-5" />
 </button>
 </div>
 </div>
 )}
 </div>
 </div>

 <footer className="mt-12 pb-8 text-center text-slate-400 text-[10px] font-bold tracking-widest uppercase">
 Imgotrip Checklist x Gemini AI Tutor
 </footer>
 </div>
 </div>
 );
};

export default App;
