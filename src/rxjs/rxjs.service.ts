import { Injectable } from "@nestjs/common";
import {
  firstValueFrom,
  toArray,
  from,
  map,
  mergeAll,
  take,
  Observable,
  catchError,
  of,
} from "rxjs";
import axios from "axios";

@Injectable()
export class RxjsService {
  private readonly githubURL = "https://api.github.com/search/repositories?q=";

  // Можно добавить другие источники
  private readonly hubs = {
    github: "https://api.github.com/search/repositories?q=",
    gitlab: "https://gitlab.com/api/v4/projects?search=",
    // и т.д.
  };

  private getFromHub(
    text: string,
    hub: string = "github",
    count: number = 10,
  ): Observable<any> {
    let url: string;

    // Выбираем URL в зависимости от hub
    if (this.hubs[hub]) {
      url = `${this.hubs[hub]}${text}`;
    } else {
      // По умолчанию GitHub
      url = `${this.hubs.github}${text}`;
    }

    console.log(`Fetching from ${hub}: ${url}`);

    return from(axios.get(url)).pipe(
      map((res: any) => {
        // Обработка разных форматов ответа от разных API
        if (hub === "github") {
          return res.data.items || [];
        } else if (hub === "gitlab") {
          return res.data || [];
        }
        return res.data || [];
      }),
      mergeAll(),
      take(count),
      catchError((error) => {
        console.error(`Error fetching from ${hub}:`, error.message);
        // Возвращаем пустой массив в случае ошибки
        return of(null).pipe(map(() => []));
      }),
    );
  }

  async searchRepositories(text: string, hub: string = "github"): Promise<any> {
    try {
      // Определяем количество результатов (можно сделать параметром)
      const count = 10;

      // Создаем Observable
      const data$ = this.getFromHub(text, hub, count).pipe(
        toArray(),
        catchError((error) => {
          console.error("Search error:", error);
          return of([]);
        }),
      );

      // Преобразуем Observable в Promise
      const results = await firstValueFrom(data$);

      // Форматируем результаты для единообразного отображения
      return this.formatResults(results, hub);
    } catch (error) {
      console.error("Search repositories error:", error);
      return [];
    }
  }

  private formatResults(results: any[], hub: string): any[] {
    if (!results || results.length === 0) {
      return [];
    }

    return results.map((item) => {
      // Базовый формат для GitHub
      if (hub === "github") {
        return {
          id: item.id,
          name: item.name,
          full_name: item.full_name,
          description: item.description,
          html_url: item.html_url,
          stargazers_count: item.stargazers_count,
          forks_count: item.forks_count,
          language: item.language,
          updated_at: item.updated_at,
          topics: item.topics || [],
          fork: item.fork,
          size: item.size,
        };
      }
      // Формат для GitLab
      else if (hub === "gitlab") {
        return {
          id: item.id,
          name: item.name,
          full_name: item.name_with_namespace,
          description: item.description,
          html_url: item.web_url,
          stargazers_count: item.star_count || 0,
          forks_count: item.forks_count || 0,
          language: null, // GitLab не предоставляет язык по умолчанию
          updated_at: item.last_activity_at,
          topics: item.topics || [],
          fork: false,
          size: null,
        };
      }
      // Общий формат для других источников
      return item;
    });
  }
}
