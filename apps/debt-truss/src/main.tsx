import { mountApp } from '@x10/shared/runtime';
import { ClipboardCheck, Gauge, Hammer, Info, Landmark, Paintbrush, Search } from 'lucide-react';
import type { ReactNode } from 'react';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const icons: Record<string, ReactNode> = {
  '/': <Landmark className="size-4" />,
  '/survey': <Search className="size-4" />,
  '/plan': <Paintbrush className="size-4" />,
  '/stage': <Hammer className="size-4" />,
  '/gauge': <Gauge className="size-4" />,
  '/report': <ClipboardCheck className="size-4" />,
  '/about': <Info className="size-4" />,
};

const nav = config.nav.map((item) => ({
  ...item,
  icon: icons[item.to],
}));

mountApp({ ...config, nav }, <App />);
