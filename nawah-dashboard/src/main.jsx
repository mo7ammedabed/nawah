import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AppProviders } from './app/providers';
import RoleRouter from '@/app/RoleRouter.jsx';
import '@/shared/styles/globals.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppProviders>
        <RoleRouter />
      </AppProviders>
    </BrowserRouter>
  </React.StrictMode>
);
