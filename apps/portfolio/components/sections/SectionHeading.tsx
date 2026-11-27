export const SectionHeading = ({
  id,
  number,
  children,
  className = 'mb-16',
}: {
  id: string;
  number: string;
  children: string;
  className?: string;
}) => (
  <h2 id={id} className={`text-3xl font-bold reveal ${className}`}>
    <span className="text-brand">
      {'>'} {number}.
    </span>{' '}
    {children}
  </h2>
);
