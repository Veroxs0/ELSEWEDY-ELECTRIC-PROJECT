const symbols = {
  accuracy: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3m0 14v3M2 12h3m14 0h3" />
    </>
  ),
  cost: (
    <>
      <path d="M4 5v14h16M7 9l4 4 4-3 5 5" />
      <path d="M16 15h4v-4" />
    </>
  ),
  speed: <path d="M13 2 5 13h6l-1 9 9-12h-6l1-8Z" />,
  compliance: (
    <>
      <path d="M12 3 4.5 6v5.5c0 4.5 3.1 7.7 7.5 9.5 4.4-1.8 7.5-5 7.5-9.5V6L12 3Z" />
      <path d="m8.5 12 2.5 2.5 4.8-5" />
    </>
  ),
};

function FeatureIcon({ name }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {symbols[name]}
    </svg>
  );
}

export default FeatureIcon;
