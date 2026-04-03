export interface NotionTask {
  id: string;
  name: string;
  status: string;
  category: string;
  dueMonth: string;
  assignee: string;
  notes: string;
  notionUrl: string;
}

export async function fetchTasks(): Promise<NotionTask[]> {
  try {
    const response = await fetch('/api/tasks');
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching tasks:', error);
    return [];
  }
}
