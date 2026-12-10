import { createFileRoute } from '@tanstack/react-router';
import { Telemetry } from '@/components/telemetry';
import { RequireRole } from '@/components/require-role';
export const Route = createFileRoute('/')({head:()=>({meta:[{title:'Visão geral | SS Telemática'},{name:'description',content:'Acompanhe sua frota, eficiência e recomendações da Selma em um só lugar.'},{property:'og:title',content:'Visão geral | SS Telemática'},{property:'og:description',content:'Inteligência que move sua frota.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:()=> <RequireRole role="gestor"><Telemetry/></RequireRole>});
