export default function GlassPanel({ as: Element = 'div', className = '', ...props }) {
  return <Element className={`glass ${className}`} {...props} />;
}
