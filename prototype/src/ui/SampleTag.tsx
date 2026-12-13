import { useDemo } from '../config/demo';
import './ui.css';

/** Marks a view that still shows sample content when real data is on (until a later step wires it). */
export default function SampleTag() {
  return useDemo() ? null : <span className="sample-tag">sample</span>;
}
