import { createFileRoute } from '@tanstack/react-router';
import { Telemetry } from '@/components/telemetry';
import { RequireRole } from '@/components/require-role';
export const Route = createFileRoute('/mapa')({head:()=>({meta:[{title:'Mapa ao vivo | SS Telemática'},{name:'description',content:'Mapa ao vivo: inteligência para a operação da sua frota com a SS Telemática.'},{property:'og:title',content:'Mapa ao vivo | SS Telemática'},{property:'og:description',content:'Dados conectados para decisões melhores na sua frota.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:()=> <RequireRole role="gestor"><Telemetry view="Mapa ao vivo"/></RequireRole>});
