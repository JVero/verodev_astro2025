import React, { useState } from 'react';
import ConnectDotsTask from './ConnectDotsTask';

const ThesisConnectDots = () => {
  const [completedConditions, setCompletedConditions] = useState({});

  const handleComplete = (data) => {
    if (typeof window !== 'undefined') {
      window.__thesisData = window.__thesisData || {};
      window.__thesisData[data.difficulty] = data;
      window.dispatchEvent(new CustomEvent('thesis-data-update'));
    }
    setCompletedConditions(prev => ({ ...prev, [data.difficulty]: true }));
  };

  const numCompleted = Object.keys(completedConditions).length;

  const tracker = numCompleted > 0 && (
    <div className="condition-tracker" aria-live="polite">
      <span>
        Numbers{' '}
        {completedConditions.numbers ? <span className="done">recorded</span> : <span>not yet</span>}
      </span>
      <span>
        Alternating{' '}
        {completedConditions.alternating ? <span className="done">recorded</span> : <span>not yet</span>}
      </span>
      <span style={{ flexBasis: '100%', color: numCompleted === 2 ? 'var(--rust)' : 'var(--ink-mid)' }}>
        {numCompleted === 1
          ? 'Switch condition and draw again to compare your movement across both.'
          : 'Both conditions recorded. Scroll down to see your analysis.'}
      </span>
    </div>
  );

  return <ConnectDotsTask onComplete={handleComplete} footer={tracker} />;
};

export default ThesisConnectDots;
