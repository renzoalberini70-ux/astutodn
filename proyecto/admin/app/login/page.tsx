'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { iniciarSesion, restaurar } from '@/store/authSlice';

function Login() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const params = useSearchParams();
  const { sesion, cargando, error } = useAppSelector((s) => s.auth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => { dispatch(restaurar()); }, [dispatch]);
  useEffect(() => { if (sesion) router.replace('/'); }, [sesion, router]);

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    dispatch(iniciarSesion({ email, password }));
  };

  return (
    <main className="grid min-h-screen place-items-center bg-chalk px-4">
      <form onSubmit={enviar} className="flex w-full max-w-[400px] flex-col gap-5 bg-paper p-8 shadow-sm">
        <div>
          <span className="etiqueta opacity-60">Panel del local</span>
          <h1 className="titulo mt-1 text-5xl">ASTUTODN</h1>
        </div>
        {params.get('vencida') && <p className="m-0 bg-warnbg px-3 py-2 text-sm text-warn">Tu sesión venció. Ingresá de nuevo.</p>}
        <div className="campo">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" />
        </div>
        <div className="campo">
          <label htmlFor="password">Contraseña</label>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input" />
        </div>
        {error && <p className="m-0 text-sm text-sale" role="alert">{error}</p>}
        <button type="submit" disabled={cargando} className="btn-solid">{cargando ? 'Ingresando…' : 'Ingresar'}</button>
      </form>
    </main>
  );
}

export default function Pagina() {
  return <Suspense><Login /></Suspense>;
}
