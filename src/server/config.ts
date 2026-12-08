// Lee las variables de entorno. Si falta una, el servidor no arranca.
import { existsSync } from 'node:fs';

export interface Config {
  mcUrl: string;
  mcClientId: string;
  mcClientSecret: string;
  mcDeKey: string;
  pagoUrl: string;
  appSecret: string;
  rutaBase: string;
  simularPago: boolean;
}

export function leerConfig(): Config {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const pedir = (nombre: string): string => {
    const valor = process.env[nombre]?.trim();
    if (!valor) throw new Error(`Falta la variable de entorno ${nombre}`);
    return valor;
  };
  const appSecret = pedir('APP_SECRET');
  if (appSecret.length < 32) throw new Error('APP_SECRET debe tener al menos 32 caracteres');
  return {
    mcUrl: pedir('MC_BASE_URL').replace(/\/+$/, ''),
    mcClientId: pedir('MC_CLIENT_ID'),
    mcClientSecret: pedir('MC_CLIENT_SECRET'),
    mcDeKey: pedir('MC_DE_KEY'),
    pagoUrl: pedir('PAY_BASE_URL').replace(/\/+$/, ''),
    appSecret,
    rutaBase: process.env.DB_PATH?.trim() || 'datos/espera.db',
    simularPago: process.env.SIMULAR_PAGO?.trim() === 'true',
  };
}
