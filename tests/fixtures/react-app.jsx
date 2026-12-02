import { useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MatFrame } from '../../react/index.mjs';

window.events = [];

function App() {
  const ref = useRef(null);
  const [theme, setTheme] = useState('light');
  const [lazy, setLazy] = useState(false);
  const [shown, setShown] = useState(true);
  window.fref = ref; window.setTheme = setTheme; window.setLazy = setLazy; window.setShown = setShown;
  const handlers = useMemo(() => ({ hello: (v) => { window.events.push('hello:' + v); return 'hi from react'; } }), []);
  if (!shown) return null;
  return (
    <MatFrame
      ref={ref}
      src="http://127.0.0.1:4174/tests/fixtures/react-child.html"
      autoHeight
      handshake
      lazy={lazy}
      sandbox="strict"
      theme={theme}
      minHeight={40}
      className="cls"
      handlers={handlers}
      onStateChange={(d) => window.events.push('state:' + d.state)}
      onReady={() => window.events.push('ready')}
      onResize={(d) => window.events.push('resize')}
    />
  );
}

createRoot(document.getElementById('root')).render(<App />);
