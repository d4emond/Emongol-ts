import { MINI_HTML } from './src/web/generated';

export default function App() {
  return (
    <iframe
      title="Emongol TypeScript app preview"
      srcDoc={MINI_HTML}
      style={{
        display: 'block',
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        border: 0,
        background: '#e3efff',
      }}
    />
  );
}
