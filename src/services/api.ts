const API_BASE_URL = 'https://crewman-runaround-kerchief.ngrok-free.dev/api';
//const API_BASE_URL = 'http://localhost:3006/api';

const requestHeaders = {
  'ngrok-skip-browser-warning': 'true',
};

async function parseResponse(response: Response) {
  if (!response.ok) {
    let message = `Error ${response.status}: ${response.statusText}`;
    try {
      const data = await response.json();
      if (data && typeof data === 'object') {
        message = data.error || data.message || message;
      }
    } catch {
      // La respuesta no era JSON; se conserva el mensaje genérico.
    }
    throw new Error(message);
  }

  try {
    return await response.json();
  } catch {
    return null;
  }
}

export const api = {
  async put(endpoint: string, data: any) {
    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'PUT',
        headers: {
          ...requestHeaders,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      return await parseResponse(response);
    } catch (error) {
      console.error(`API PUT Error [${endpoint}]:`, error);
      throw error;
    }
  },

  async delete(endpoint: string) {
    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'DELETE',
        headers: requestHeaders,
      });
      return await parseResponse(response);
    } catch (error) {
      console.error(`API DELETE Error [${endpoint}]:`, error);
      throw error;
    }
  },

  async get<T = any>(endpoint: string): Promise<T | null> {
    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        headers: requestHeaders,
      });
      return await parseResponse(response);
    } catch (error) {
      console.error(`API GET Error [${endpoint}]:`, error);
      throw error;
    }
  },

  async post<T = any>(endpoint: string, data: any): Promise<T | null> {
    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          ...requestHeaders,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      return await parseResponse(response);
    } catch (error) {
      console.error(`API POST Error [${endpoint}]:`, error);
      throw error;
    }
  },

  async getByCode(endpoint: string, code: string) {
    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}/${code}`, {
        headers: requestHeaders,
      });
      return await parseResponse(response);
    } catch (error) {
      console.error(`API GET_BY_CODE Error [${endpoint}/${code}]:`, error);
      throw error;
    }
  },
};
