import { gpus } from '../../data/gpus.js';
import { gpuMarkdown } from '../../data/export.js';
export const getStaticPaths = () => gpus.map((gpu) => ({ params: { slug: gpu.slug }, props: { gpu } }));
export const GET = ({ props }) => new Response(gpuMarkdown(props.gpu), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
