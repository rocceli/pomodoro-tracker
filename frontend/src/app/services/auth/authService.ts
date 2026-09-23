import { axiosHelper } from '../../helpers/axios/axiosHelper';
import { urlService } from '../../urls/urlService';
import { Url } from '../../urls/urls';
import type { AuthResponse, LoginRequest, RegisterRequest } from './authTypes';

const register = async (request: RegisterRequest): Promise<AuthResponse> => {
  const instance = axiosHelper.createUnsecuredInstance();
  const { data } = await instance.post<AuthResponse>(urlService.getUrl(Url.REGISTER_URL), request);
  return data;
};

const login = async (request: LoginRequest): Promise<AuthResponse> => {
  const instance = axiosHelper.createUnsecuredInstance();
  const { data } = await instance.post<AuthResponse>(urlService.getUrl(Url.LOGIN_URL), request);
  return data;
};

export const authService = {
  register,
  login,
};
