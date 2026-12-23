import { useCallback, useEffect, useRef, useState } from 'react';
import {
  archiveHabit as archiveHabitRequest,
  createHabit,
  getHabitErrorMessage,
  getHabits,
  updateHabit as updateHabitRequest,
} from '../api/habit.api';

function sortHabits(habits) {
  return [...habits].sort(
    (first, second) =>
      first.order - second.order ||
      new Date(first.createdAt || 0) - new Date(second.createdAt || 0)
  );
}

export function useHabits(period) {
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestVersion = useRef(0);

  const refresh = useCallback(async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    setError('');
    try {
      const response = await getHabits();
      if (version === requestVersion.current) {
        setHabits(sortHabits(response.habits || []));
      }
      return true;
    } catch (requestError) {
      if (version === requestVersion.current) {
        setError(getHabitErrorMessage(requestError));
      }
      return false;
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(refresh);
  }, [period?.year, period?.month, refresh]);

  const runMutation = useCallback(async (request, apply) => {
    requestVersion.current += 1;
    setError('');
    try {
      const response = await request();
      requestVersion.current += 1;
      setLoading(false);
      apply(response.habit);
      return response.habit;
    } catch (requestError) {
      requestVersion.current += 1;
      setLoading(false);
      setError(getHabitErrorMessage(requestError));
      throw requestError;
    }
  }, []);

  const addHabit = useCallback(
    (payload) =>
      runMutation(() => createHabit(payload), (habit) => {
        setHabits((current) => sortHabits([...current, habit]));
      }),
    [runMutation]
  );

  const editHabit = useCallback(
    (id, payload) =>
      runMutation(() => updateHabitRequest(id, payload), (habit) => {
        setHabits((current) =>
          sortHabits(current.map((item) => (item.id === id ? habit : item)))
        );
      }),
    [runMutation]
  );

  const archiveHabit = useCallback(
    (id) =>
      runMutation(() => archiveHabitRequest(id), () => {
        setHabits((current) => current.filter((item) => item.id !== id));
      }),
    [runMutation]
  );

  return { habits, loading, error, refresh, addHabit, editHabit, archiveHabit };
}
