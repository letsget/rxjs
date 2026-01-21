import { Controller, Get, Query, Render } from "@nestjs/common";
import { RxjsService } from "./rxjs.service";
import { IParamText } from "./interfaces/text-param";

@Controller("rxjs")
export class RxjsController {
  constructor(private rxjsService: RxjsService) {}

  @Get()
  @Render("search")
  getRxjs() {
    return {
      title: "RxJS GitHub Search",
      message: "Введите текст для поиска репозиториев",
      query: "",
      results: [],
      showResults: false,
      error: null,
    };
  }

  @Get("repositories/")
  async repositories(@Query() { text, hub }: IParamText) {
    // Для live search hub может быть не нужен, но оставляем для совместимости
    // Можно добавить параметр count для количества результатов
    console.log("Search for:", text, "hub:", hub);

    if (!text || text.trim().length < 2) {
      return {
        success: false,
        message: "Введите минимум 2 символа",
        results: [],
        query: text || "",
      };
    }

    try {
      const results = await this.rxjsService.searchRepositories(
        text,
        hub || "github",
      );
      return {
        success: true,
        results: results,
        query: text,
        count: results.length,
      };
    } catch (error) {
      console.error("Search error:", error);
      return {
        success: false,
        message: "Ошибка при поиске репозиториев",
        results: [],
        query: text,
      };
    }
  }
}
