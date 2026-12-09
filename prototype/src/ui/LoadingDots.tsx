export default function LoadingDots({ text }: { text: string }) {
  return (
    <div className="loading" role="status">
      <span className="loading__dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span>{text}</span>
    </div>
  );
}
