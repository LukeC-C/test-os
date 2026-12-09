// Registers every pane and tab component with the workspace registry.
import AgentBar from '../agents/AgentBar';
import ChatBox from '../agents/ChatBox';
import { paneRegistry } from './registry';

paneRegistry.agents = AgentBar;
paneRegistry.chat = ChatBox;
