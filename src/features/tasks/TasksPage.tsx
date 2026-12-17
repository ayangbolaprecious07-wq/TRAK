import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  Circle,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthContext';
import { db } from '@/lib/dexie';
import { deleteTask, toggleTaskCompleted } from '@/services/dataService';
import type { TaskRecord } from '@/types/database';
import { formatDisplayDate, toLocalDateString } from '@/utils/internship';
import { TaskModal } from './TaskModal';

type TaskTab = 'today' | 'upcoming' | 'completed';

export function TasksPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<TaskTab>('today');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);
  const [deletingTask, setDeletingTask] = useState<TaskRecord | null>(null);

  const tasks = useLiveQuery(
    async () => {
      if (!user) return [];
      const rows = await db.tasks.where('user_id').equals(user.id).toArray();
      return rows.sort((a, b) =>
        (a.due_date ?? '9999-12-31').localeCompare(b.due_date ?? '9999-12-31')
      );
    },
    [user?.id],
    []
  );

  const today = toLocalDateString();

  const filteredTasks = useMemo(() => {
    if (activeTab === 'completed') {
      return tasks.filter((t) => t.completed);
    }
    if (activeTab === 'today') {
      // Today tab surfaces tasks due today or overdue pending tasks
      return tasks.filter(
        (t) => !t.completed && (!t.due_date || t.due_date <= today)
      );
    }
    // Upcoming pending tasks
    return tasks.filter((t) => !t.completed && t.due_date && t.due_date > today);
  }, [tasks, activeTab, today]);

  return (
    <div className="space-y-4">
      {/* Segment tabs matching reference: Today | Upcoming | Completed */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[var(--ih-border)] bg-[var(--ih-surface)] p-1.5">
        {(
          [
            { key: 'today', label: 'Today' },
            { key: 'upcoming', label: 'Upcoming' },
            { key: 'completed', label: 'Completed' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`min-h-9 rounded-xl text-xs font-bold transition-colors ${
              activeTab === tab.key
                ? 'bg-[var(--ih-primary)] text-white shadow-sm'
                : 'text-[var(--ih-text-secondary)] hover:text-[var(--ih-text)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-5 w-5" />}
          title={
            activeTab === 'completed'
              ? 'No completed tasks yet'
              : activeTab === 'upcoming'
                ? 'No upcoming tasks scheduled'
                : 'No tasks created yet'
          }
          description="Create tasks with deadlines and priority levels to stay on top of your internship deliverables."
          action={
            <Button
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditingTask(null);
                setModalOpen(true);
              }}
            >
              Add Task
            </Button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filteredTasks.map((task) => {
            const isOverdue =
              !task.completed && Boolean(task.due_date && task.due_date < today);

            return (
              <Card key={task.id} className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!user) return;
                      await toggleTaskCompleted(user.id, task.id);
                      showToast(
                        task.completed ? 'Task reopened.' : 'Task completed.',
                        'success'
                      );
                    }}
                    className="flex flex-1 items-start gap-3 text-left"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ih-primary)]" />
                    ) : (
                      <Circle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ih-text-muted)]" />
                    )}
                    <div>
                      <p
                        className={`text-sm font-bold ${
                          task.completed
                            ? 'line-through text-[var(--ih-text-muted)]'
                            : 'text-[var(--ih-text)]'
                        }`}
                      >
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="mt-0.5 text-xs text-[var(--ih-text-secondary)]">
                          {task.description}
                        </p>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[var(--ih-text-muted)]">
                        {task.due_date ? (
                          <span>
                            Due {formatDisplayDate(task.due_date)}
                            {task.due_time ? ` at ${task.due_time}` : ''}
                          </span>
                        ) : (
                          <span>No deadline set</span>
                        )}
                        {isOverdue && (
                          <Badge variant="danger">Overdue</Badge>
                        )}
                      </div>
                    </div>
                  </button>

                  <Badge
                    variant={
                      task.completed
                        ? 'success'
                        : task.priority === 'high'
                          ? 'danger'
                          : task.priority === 'medium'
                            ? 'warning'
                            : 'primary'
                    }
                  >
                    {task.completed
                      ? 'Done'
                      : task.priority.charAt(0).toUpperCase() +
                        task.priority.slice(1)}
                  </Badge>
                </div>

                <div className="flex justify-end gap-2 border-t border-[var(--ih-border)] pt-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    leftIcon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setEditingTask(task);
                      setModalOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    leftIcon={
                      <Trash2 className="h-3.5 w-3.5 text-[var(--ih-danger)]" />
                    }
                    onClick={() => setDeletingTask(task)}
                  >
                    <span className="text-[var(--ih-danger)]">Delete</span>
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Button
        fullWidth
        size="lg"
        leftIcon={<Plus className="h-4 w-4" />}
        onClick={() => {
          setEditingTask(null);
          setModalOpen(true);
        }}
      >
        Add Task
      </Button>

      <TaskModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingTask={editingTask}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        title="Delete Task"
        description={
          deletingTask
            ? `Delete "${deletingTask.title}" permanently?`
            : ''
        }
        onClose={() => setDeletingTask(null)}
        onConfirm={async () => {
          if (!user || !deletingTask) return;
          await deleteTask(user.id, deletingTask.id);
          showToast('Task deleted.', 'success');
          setDeletingTask(null);
        }}
      />
    </div>
  );
}