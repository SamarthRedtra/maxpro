import type {Metadata} from 'next';
import {isFrappeMode} from '@/lib/data-mode';
export const metadata:Metadata={robots:{index:false,follow:false},title:isFrappeMode?'Workspace | AqarPro':'Fictional agency workspace | AqarPro'};
import {GeminiDemoProvider} from '@/components/gemini/demo-provider';
import {WorkspaceShell} from '@/components/workspace/workspace-shell';
export default function Layout({children}: {children: React.ReactNode}) {
  return <GeminiDemoProvider><WorkspaceShell>{children}</WorkspaceShell></GeminiDemoProvider>;
}
