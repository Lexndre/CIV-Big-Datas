import type { ComponentProps } from 'react';
import { Link } from 'react-router';

type LienProps = Omit<ComponentProps<'a'>, 'href'> & { vers: string };

/** Lien interne si l'adresse commence par « / », lien ordinaire sinon. */
export const Lien = ({ vers, ...reste }: LienProps) =>
  vers.startsWith('/') ? <Link to={vers} {...reste} /> : <a href={vers} {...reste} />;
