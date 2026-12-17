import { Icon } from './ProjectIcon.styled';
import type { ProjectIconName } from '../../../../pages/types/project.types';
import cart from '../../../../images/cart.svg';
import cloud from '../../../../images/cloud.svg';
import cpu from '../../../../images/cpu.svg';
import database from '../../../../images/database.svg';
import dollar from '../../../../images/dollar.svg';
import folder from '../../../../images/folder.svg';
import globe from '../../../../images/globe.svg';
import graph from '../../../../images/graph.svg';
import mobile from '../../../../images/mobile.svg';
import server from '../../../../images/server.svg';
import shield from '../../../../images/shield.svg';

const icons: Record<ProjectIconName, string> = {
  folder,
  cart,
  cloud,
  cpu,
  database,
  dollar,
  globe,
  graph,
  mobile,
  server,
  shield,
};

export const iconNames = Object.keys(icons) as ProjectIconName[];

const ProjectIcon = ({ icon = 'folder' }: { icon?: ProjectIconName }) => {
  return <Icon src={icons[icon]} alt="icon" />;
};

export default ProjectIcon;
