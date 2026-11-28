import Icon from '../Icons.jsx';

const questions = [
  'How much did I spend this month?',
  'Which category has the highest expenses?',
  'How can I reduce my expenses?',
  'Compare this month with last month.',
  'How much money did I save?',
];

export default function SuggestedQuestions({ disabled, onSelect }) {
  return (
    <section className="suggested-questions" aria-labelledby="suggested-questions-title">
      <h3 id="suggested-questions-title">Try asking</h3>
      <div className="suggested-question-list">
        {questions.map((question) => (
          <button
            type="button"
            className="suggested-question"
            key={question}
            onClick={() => onSelect(question)}
            disabled={disabled}
          >
            <span>{question}</span>
            <Icon name="arrow" size={15} />
          </button>
        ))}
      </div>
    </section>
  );
}
