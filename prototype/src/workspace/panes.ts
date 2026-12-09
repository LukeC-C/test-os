// Registers every pane and tab component with the workspace registry.
import AgentBar from '../agents/AgentBar';
import AdminConsole from '../panes/AdminConsole';
import ChatBox from '../agents/ChatBox';
import AppField from '../panes/AppField';
import BrowserPane, { BrowserTab } from '../panes/BrowserPane';
import CalendarPane from '../panes/CalendarPane';
import EmailPane from '../panes/EmailPane';
import IdeasPane from '../panes/IdeasPane';
import NotesPane from '../panes/NotesPane';
import ProductsPane from '../panes/ProductsPane';
import TodoPane from '../panes/TodoPane';
import WardrobePane from '../panes/WardrobePane';
import WorkTabsPane from '../panes/WorkTabsPane';
import FilesTab from '../tabs/FilesTab';
import NoteEditorTab from '../tabs/NoteEditorTab';
import TerminalTab from '../tabs/TerminalTab';
import { paneRegistry, tabRegistry } from './registry';

paneRegistry.agents = AgentBar;
paneRegistry.chat = ChatBox;
paneRegistry.todo = TodoPane;
paneRegistry.notes = NotesPane;
paneRegistry.browser = BrowserPane;
paneRegistry.email = EmailPane;
paneRegistry.workTabs = WorkTabsPane;
paneRegistry.appField = AppField;
paneRegistry.ideas = IdeasPane;
paneRegistry.calendar = CalendarPane;
paneRegistry.products = ProductsPane;
paneRegistry.wardrobe = WardrobePane;
paneRegistry.adminConsole = AdminConsole;

tabRegistry.noteEditor = NoteEditorTab;
tabRegistry.browser = BrowserTab;
tabRegistry.terminal = TerminalTab;
tabRegistry.files = FilesTab;
