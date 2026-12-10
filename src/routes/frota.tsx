import { createFileRoute } from '@tanstack/react-router';
import { Telemetry } from '@/components/telemetry';
import { RequireRole } from '@/components/require-role';
export const Route = createFileRoute('/frota')({head:()=>({meta:[{title:'Minha frota | SS Telemática'},{name:'description',content:'Minha frota: inteligência para a operação da sua frota com a SS Telemática.'},{property:'og:title',content:'Minha frota | SS Telemática'},{property:'og:description',content:'Dados conectados para decisões melhores na sua frota.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:()=> <RequireRole role="gestor"><Telemetry view="Minha frota"/></RequireRole>});
