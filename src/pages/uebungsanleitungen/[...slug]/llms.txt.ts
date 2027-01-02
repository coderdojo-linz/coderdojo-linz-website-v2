import type { APIRoute, InferGetStaticPropsType } from 'astro';
import { areaFile } from '../../../lib/llms';
import { topics } from '../../../lib/uebungen';

export const getStaticPaths = () => topics.map((entry) => ({ params: { slug: entry.id }, props: { entry } }));

export const GET: APIRoute<InferGetStaticPropsType<typeof getStaticPaths>> = ({ props }) => new Response(areaFile(props.entry));
